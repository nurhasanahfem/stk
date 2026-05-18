package repository

import (
	"context"
	"errors"
	"fmt"

	"backendGolang/internal/model"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var ErrNotFound = errors.New("menu not found")
var ErrCircular = errors.New("circular reference: cannot set descendant as parent")

type MenuRepo struct {
	pool *pgxpool.Pool
}

func NewMenuRepo(pool *pgxpool.Pool) *MenuRepo {
	return &MenuRepo{pool: pool}
}

// FindAll returns the full menu tree using a recursive CTE.
func (r *MenuRepo) FindAll(ctx context.Context) ([]model.Menu, error) {
	rows, err := r.pool.Query(ctx, `
		WITH RECURSIVE tree AS (
			SELECT id, name, slug, "order", depth, is_active, parent_id,
				created_at, updated_at, ARRAY["order"] AS path
			FROM menus WHERE parent_id IS NULL
			UNION ALL
			SELECT m.id, m.name, m.slug, m."order", m.depth, m.is_active, m.parent_id,
				m.created_at, m.updated_at, t.path || m."order"
			FROM menus m INNER JOIN tree t ON m.parent_id = t.id
		)
		SELECT id, name, slug, "order", depth, is_active, parent_id, created_at, updated_at
		FROM tree ORDER BY path
	`)
	if err != nil {
		return nil, fmt.Errorf("find all: %w", err)
	}
	defer rows.Close()

	flat, err := scanRows(rows)
	if err != nil {
		return nil, err
	}
	return buildTree(flat), nil
}

// FindOne returns a single menu item with its direct children.
func (r *MenuRepo) FindOne(ctx context.Context, id uuid.UUID) (*model.Menu, error) {
	m, err := r.findByID(ctx, id)
	if err != nil {
		return nil, err
	}
	children, err := r.findDirectChildren(ctx, id)
	if err != nil {
		return nil, err
	}
	m.Children = children
	return m, nil
}

// FindSubtree returns the tree rooted at a given menu item.
func (r *MenuRepo) FindSubtree(ctx context.Context, rootID uuid.UUID) (*model.Menu, error) {
	rows, err := r.pool.Query(ctx, `
		WITH RECURSIVE tree AS (
			SELECT id, name, slug, "order", depth, is_active, parent_id,
				created_at, updated_at, ARRAY["order"] AS path
			FROM menus WHERE id = $1
			UNION ALL
			SELECT m.id, m.name, m.slug, m."order", m.depth, m.is_active, m.parent_id,
				m.created_at, m.updated_at, t.path || m."order"
			FROM menus m INNER JOIN tree t ON m.parent_id = t.id
		)
		SELECT id, name, slug, "order", depth, is_active, parent_id, created_at, updated_at
		FROM tree ORDER BY path
	`, rootID)
	if err != nil {
		return nil, fmt.Errorf("find subtree: %w", err)
	}
	defer rows.Close()

	flat, err := scanRows(rows)
	if err != nil {
		return nil, err
	}
	if len(flat) == 0 {
		return nil, ErrNotFound
	}
	tree := buildTree(flat)
	return &tree[0], nil
}

// Create inserts a new menu item.
func (r *MenuRepo) Create(ctx context.Context, dto model.CreateMenuDTO) (*model.Menu, error) {
	var depth int
	var parentID *uuid.UUID

	if dto.ParentID != nil {
		parent, err := r.findByID(ctx, *dto.ParentID)
		if err != nil {
			return nil, fmt.Errorf("parent: %w", err)
		}
		depth = parent.Depth + 1
		parentID = dto.ParentID
	} else {
		depth = 0
		parentID = nil
	}

	order := 0
	if dto.Order != nil {
		order = *dto.Order
	}
	isActive := true
	if dto.IsActive != nil {
		isActive = *dto.IsActive
	}

	var id uuid.UUID
	err := r.pool.QueryRow(ctx, `
		INSERT INTO menus (name, slug, "order", depth, is_active, parent_id)
		VALUES ($1, $2, $3, $4, $5, $6) RETURNING id
	`, dto.Name, dto.Slug, order, depth, isActive, parentID).Scan(&id)
	if err != nil {
		return nil, fmt.Errorf("create: %w", err)
	}
	return r.FindOne(ctx, id)
}

// Update modifies an existing menu item.
func (r *MenuRepo) Update(ctx context.Context, id uuid.UUID, dto model.UpdateMenuDTO) (*model.Menu, error) {
	current, err := r.findByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if dto.Name != nil {
		current.Name = *dto.Name
	}
	if dto.Slug != nil {
		current.Slug = dto.Slug
	}
	if dto.Order != nil {
		current.Order = *dto.Order
	}
	if dto.IsActive != nil {
		current.IsActive = *dto.IsActive
	}

	parentChanged := false
	if dto.ParentID != nil {
		if *dto.ParentID == id {
			return nil, errors.New("cannot set self as parent")
		}
		isDesc, err := r.isDescendantOf(ctx, *dto.ParentID, id)
		if err != nil {
			return nil, err
		}
		if isDesc {
			return nil, ErrCircular
		}
		current.ParentID = dto.ParentID
		if *dto.ParentID == uuid.Nil {
			current.ParentID = nil
			current.Depth = 0
		} else {
			parent, err := r.findByID(ctx, *dto.ParentID)
			if err != nil {
				return nil, fmt.Errorf("parent: %w", err)
			}
			current.Depth = parent.Depth + 1
		}
		parentChanged = true
	}

	_, err = r.pool.Exec(ctx, `
		UPDATE menus SET name=$2, slug=$3, "order"=$4, depth=$5, is_active=$6,
			parent_id=$7, updated_at=now() WHERE id=$1
	`, id, current.Name, current.Slug, current.Order, current.Depth,
		current.IsActive, current.ParentID)
	if err != nil {
		return nil, fmt.Errorf("update: %w", err)
	}

	if parentChanged {
		_ = r.updateDescendantDepths(ctx, id, current.Depth)
	}
	return r.FindOne(ctx, id)
}

// Delete removes a menu item and all descendants (FK cascade).
func (r *MenuRepo) Delete(ctx context.Context, id uuid.UUID) error {
	ct, err := r.pool.Exec(ctx, `DELETE FROM menus WHERE id = $1`, id)
	if err != nil {
		return fmt.Errorf("delete: %w", err)
	}
	if ct.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

// Move moves a menu item to a new parent/position (bonus).
func (r *MenuRepo) Move(ctx context.Context, id uuid.UUID, dto model.MoveMenuDTO) (*model.Menu, error) {
	if dto.NewParentID != nil && *dto.NewParentID == id {
		return nil, errors.New("cannot set self as parent")
	}
	if dto.NewParentID != nil && *dto.NewParentID != uuid.Nil {
		isDesc, err := r.isDescendantOf(ctx, *dto.NewParentID, id)
		if err != nil {
			return nil, err
		}
		if isDesc {
			return nil, ErrCircular
		}
	}

	var newDepth int
	if dto.NewParentID == nil || *dto.NewParentID == uuid.Nil {
		newDepth = 0
		_, err := r.pool.Exec(ctx, `
			UPDATE menus SET parent_id=NULL, depth=0, "order"=$2, updated_at=now()
			WHERE id=$1`, id, dto.NewOrder)
		if err != nil {
			return nil, fmt.Errorf("move to root: %w", err)
		}
	} else {
		parent, err := r.findByID(ctx, *dto.NewParentID)
		if err != nil {
			return nil, fmt.Errorf("parent: %w", err)
		}
		newDepth = parent.Depth + 1
		_, err = r.pool.Exec(ctx, `
			UPDATE menus SET parent_id=$2, depth=$3, "order"=$4, updated_at=now()
			WHERE id=$1`, id, *dto.NewParentID, newDepth, dto.NewOrder)
		if err != nil {
			return nil, fmt.Errorf("move: %w", err)
		}
	}

	_ = r.updateDescendantDepths(ctx, id, newDepth)
	return r.FindOne(ctx, id)
}

// Reorder changes the order within the current level (bonus).
func (r *MenuRepo) Reorder(ctx context.Context, id uuid.UUID, newOrder int) (*model.Menu, error) {
	_, err := r.pool.Exec(ctx, `
		UPDATE menus SET "order"=$2, updated_at=now() WHERE id=$1`, id, newOrder)
	if err != nil {
		return nil, fmt.Errorf("reorder: %w", err)
	}
	return r.FindOne(ctx, id)
}

// ─── Private Helpers ──────────────────────────────

func (r *MenuRepo) findByID(ctx context.Context, id uuid.UUID) (*model.Menu, error) {
	row := r.pool.QueryRow(ctx, `
		SELECT id, name, slug, "order", depth, is_active, parent_id, created_at, updated_at
		FROM menus WHERE id = $1`, id)
	m := &model.Menu{}
	err := row.Scan(&m.ID, &m.Name, &m.Slug, &m.Order, &m.Depth,
		&m.IsActive, &m.ParentID, &m.CreatedAt, &m.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("find by id: %w", err)
	}
	return m, nil
}

func (r *MenuRepo) findDirectChildren(ctx context.Context, parentID uuid.UUID) ([]model.Menu, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, name, slug, "order", depth, is_active, parent_id, created_at, updated_at
		FROM menus WHERE parent_id = $1 ORDER BY "order"`, parentID)
	if err != nil {
		return nil, fmt.Errorf("find children: %w", err)
	}
	defer rows.Close()
	return scanRows(rows)
}

func (r *MenuRepo) isDescendantOf(ctx context.Context, descendantID, ancestorID uuid.UUID) (bool, error) {
	rows, err := r.pool.Query(ctx, `
		WITH RECURSIVE descendants AS (
			SELECT id FROM menus WHERE id = $1
			UNION ALL
			SELECT m.id FROM menus m INNER JOIN descendants d ON m.parent_id = d.id
		)
		SELECT EXISTS(SELECT 1 FROM descendants WHERE id = $2)`, ancestorID, descendantID)
	if err != nil {
		return false, fmt.Errorf("is descendant: %w", err)
	}
	defer rows.Close()
	var exists bool
	if rows.Next() {
		_ = rows.Scan(&exists)
	}
	return exists, nil
}

func (r *MenuRepo) updateDescendantDepths(ctx context.Context, rootID uuid.UUID, rootDepth int) error {
	_, err := r.pool.Exec(ctx, `
		WITH RECURSIVE descendants AS (
			SELECT id, $2 AS new_depth FROM menus WHERE parent_id = $1
			UNION ALL
			SELECT m.id, d.new_depth + 1 FROM menus m
			INNER JOIN descendants d ON m.parent_id = d.id
		)
		UPDATE menus SET depth = descendants.new_depth, updated_at = now()
		FROM descendants WHERE menus.id = descendants.id`, rootID, rootDepth)
	if err != nil {
		return fmt.Errorf("update depths: %w", err)
	}
	return nil
}

// ─── Row Scanning & Tree Building ─────────────────

func scanRows(rows pgx.Rows) ([]model.Menu, error) {
	var menus []model.Menu
	for rows.Next() {
		var m model.Menu
		err := rows.Scan(&m.ID, &m.Name, &m.Slug, &m.Order, &m.Depth,
			&m.IsActive, &m.ParentID, &m.CreatedAt, &m.UpdatedAt)
		if err != nil {
			return nil, fmt.Errorf("scan: %w", err)
		}
		m.Children = []model.Menu{}
		menus = append(menus, m)
	}
	return menus, nil
}

func buildTree(flat []model.Menu) []model.Menu {
	nodeMap := make(map[uuid.UUID]*model.Menu, len(flat))
	var roots []model.Menu

	for i := range flat {
		m := flat[i]
		m.Children = []model.Menu{}
		nodeMap[m.ID] = &flat[i]
	}
	for i := range flat {
		m := &flat[i]
		if m.ParentID == nil {
			roots = append(roots, *m)
		} else {
			parent, ok := nodeMap[*m.ParentID]
			if ok {
				parent.Children = append(parent.Children, *m)
			}
		}
	}
	if roots == nil {
		roots = []model.Menu{}
	}
	return roots
}
