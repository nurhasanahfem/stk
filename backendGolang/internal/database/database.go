package database

import (
	"context"
	"database/sql"
	"fmt"
	"log"
	"time"

	_ "github.com/go-sql-driver/mysql"
)

func Connect(ctx context.Context, dsn string) (*sql.DB, error) {
	db, err := sql.Open("mysql", dsn)
	if err != nil {
		return nil, fmt.Errorf("open: %w", err)
	}

	db.SetMaxOpenConns(25)
	db.SetMaxIdleConns(5)
	db.SetConnMaxLifetime(5 * time.Minute)

	if err := db.PingContext(ctx); err != nil {
		return nil, fmt.Errorf("ping: %w", err)
	}

	log.Println("✅ Connected to MySQL")
	return db, nil
}

// RunMigrations creates the menus table if it doesn't exist.
func RunMigrations(ctx context.Context, db *sql.DB) error {
	query := `
	CREATE TABLE IF NOT EXISTS menus (
		id          CHAR(36) PRIMARY KEY DEFAULT (UUID()),
		name        VARCHAR(255) NOT NULL,
		slug        VARCHAR(255),
		` + "`order`" + `     INT NOT NULL DEFAULT 0,
		depth       INT NOT NULL DEFAULT 0,
		is_active   TINYINT(1) NOT NULL DEFAULT 1,
		parent_id   CHAR(36) DEFAULT NULL,
		created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
		updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
		FOREIGN KEY (parent_id) REFERENCES menus(id) ON DELETE SET NULL,
		INDEX idx_menus_parent_id (parent_id),
		INDEX idx_menus_order (` + "`order`" + `)
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
	`

	_, err := db.ExecContext(ctx, query)
	if err != nil {
		return fmt.Errorf("migrate: %w", err)
	}

	log.Println("✅ Database migrations applied")
	return nil
}

