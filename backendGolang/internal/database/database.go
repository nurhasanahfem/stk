package database

import (
	"context"
	"fmt"
	"log"

	"github.com/jackc/pgx/v5/pgxpool"
)

func Connect(ctx context.Context, dsn string) (*pgxpool.Pool, error) {
	config, err := pgxpool.ParseConfig(dsn)
	if err != nil {
		return nil, fmt.Errorf("parse config: %w", err)
	}

	pool, err := pgxpool.NewWithConfig(ctx, config)
	if err != nil {
		return nil, fmt.Errorf("connect: %w", err)
	}

	if err := pool.Ping(ctx); err != nil {
		return nil, fmt.Errorf("ping: %w", err)
	}

	log.Println("✅ Connected to PostgreSQL")
	return pool, nil
}

// RunMigrations creates the menus table if it doesn't exist.
func RunMigrations(ctx context.Context, pool *pgxpool.Pool) error {
	query := `
	CREATE TABLE IF NOT EXISTS menus (
		id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		name        VARCHAR(255) NOT NULL,
		slug        VARCHAR(255),
		"order"     INTEGER NOT NULL DEFAULT 0,
		depth       INTEGER NOT NULL DEFAULT 0,
		is_active   BOOLEAN NOT NULL DEFAULT true,
		parent_id   UUID REFERENCES menus(id) ON DELETE SET NULL,
		created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
		updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
	);

	CREATE INDEX IF NOT EXISTS idx_menus_parent_id ON menus(parent_id);
	CREATE INDEX IF NOT EXISTS idx_menus_order ON menus("order");
	`

	_, err := pool.Exec(ctx, query)
	if err != nil {
		return fmt.Errorf("migrate: %w", err)
	}

	log.Println("✅ Database migrations applied")
	return nil
}
