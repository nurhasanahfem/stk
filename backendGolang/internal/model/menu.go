package model

import (
	"time"

	"github.com/google/uuid"
)

// Menu represents a node in the hierarchical menu tree.
type Menu struct {
	ID        uuid.UUID  `json:"id"`
	Name      string     `json:"name"`
	Slug      *string    `json:"slug"`
	Order     int        `json:"order"`
	Depth     int        `json:"depth"`
	IsActive  bool       `json:"isActive"`
	ParentID  *uuid.UUID `json:"parentId"`
	Children  []Menu     `json:"children"`
	CreatedAt time.Time  `json:"createdAt"`
	UpdatedAt time.Time  `json:"updatedAt"`
}

// CreateMenuDTO is the request body for creating a menu item.
type CreateMenuDTO struct {
	Name     string     `json:"name"`
	Slug     *string    `json:"slug,omitempty"`
	ParentID *uuid.UUID `json:"parentId,omitempty"`
	Order    *int       `json:"order,omitempty"`
	IsActive *bool      `json:"isActive,omitempty"`
}

// UpdateMenuDTO is the request body for updating a menu item.
type UpdateMenuDTO struct {
	Name     *string    `json:"name,omitempty"`
	Slug     *string    `json:"slug,omitempty"`
	ParentID *uuid.UUID `json:"parentId,omitempty"`
	Order    *int       `json:"order,omitempty"`
	IsActive *bool      `json:"isActive,omitempty"`
}

// MoveMenuDTO is the request body for moving a menu item to a new parent/position.
type MoveMenuDTO struct {
	NewParentID *uuid.UUID `json:"newParentId,omitempty"`
	NewOrder    int        `json:"newOrder"`
}
