package main

import (
	"context"
	"database/sql"
	"flag"
	"fmt"
	"log"
	"time"

	_ "github.com/go-sql-driver/mysql"

	"backendGolang/internal/config"
	"backendGolang/internal/database"
	"backendGolang/internal/model"
	"backendGolang/internal/repository"
)

func ensureDatabase(cfg *config.Config) {
	dsn := fmt.Sprintf(
		"%s:%s@tcp(%s:%s)/?parseTime=true&charset=utf8mb4",
		cfg.DBUser, cfg.DBPassword, cfg.DBHost, cfg.DBPort,
	)

	db, err := sql.Open("mysql", dsn)
	if err != nil {
		log.Fatalf("❌ Cannot connect to MySQL: %v", err)
	}
	defer db.Close()

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err = db.ExecContext(ctx,
		fmt.Sprintf("CREATE DATABASE IF NOT EXISTS `%s` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci", cfg.DBName),
	)
	if err != nil {
		log.Fatalf("❌ Cannot create database: %v", err)
	}
	log.Printf("✅ Database \"%s\" ensured", cfg.DBName)
}

func main() {
	createDb := flag.Bool("create-db", false, "Create database before seeding")
	flag.Parse()

	cfg := config.Load()

	// Only create database when -create-db flag is passed
	if *createDb {
		ensureDatabase(cfg)
	}

	dsn := fmt.Sprintf(
		"%s:%s@tcp(%s:%s)/%s?parseTime=true&charset=utf8mb4",
		cfg.DBUser, cfg.DBPassword, cfg.DBHost, cfg.DBPort, cfg.DBName,
	)

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	db, err := database.Connect(ctx, dsn)
	if err != nil {
		log.Fatalf("❌ DB: %v", err)
	}
	defer db.Close()

	if err := database.RunMigrations(ctx, db); err != nil {
		log.Fatalf("❌ Migration: %v", err)
	}

	repo := repository.NewMenuRepo(db)

	log.Println("🌱 Seeding database...")

	home, _ := repo.Create(ctx, model.CreateMenuDTO{Name: "Home", Slug: ptr("home")})
	products, _ := repo.Create(ctx, model.CreateMenuDTO{Name: "Products", Slug: ptr("products")})
	about, _ := repo.Create(ctx, model.CreateMenuDTO{Name: "About Us", Slug: ptr("about")})
	contact, _ := repo.Create(ctx, model.CreateMenuDTO{Name: "Contact", Slug: ptr("contact")})

	electronics, _ := repo.Create(ctx, model.CreateMenuDTO{Name: "Electronics", Slug: ptr("electronics"), ParentID: &products.ID})
	clothing, _ := repo.Create(ctx, model.CreateMenuDTO{Name: "Clothing", Slug: ptr("clothing"), ParentID: &products.ID})
	books, _ := repo.Create(ctx, model.CreateMenuDTO{Name: "Books", Slug: ptr("books"), ParentID: &products.ID})

	repo.Create(ctx, model.CreateMenuDTO{Name: "Laptops", Slug: ptr("laptops"), ParentID: &electronics.ID})
	repo.Create(ctx, model.CreateMenuDTO{Name: "Smartphones", Slug: ptr("smartphones"), ParentID: &electronics.ID})
	repo.Create(ctx, model.CreateMenuDTO{Name: "Accessories", Slug: ptr("accessories"), ParentID: &electronics.ID})

	mens, _ := repo.Create(ctx, model.CreateMenuDTO{Name: "Men's", Slug: ptr("mens"), ParentID: &clothing.ID})
	repo.Create(ctx, model.CreateMenuDTO{Name: "Women's", Slug: ptr("womens"), ParentID: &clothing.ID})

	repo.Create(ctx, model.CreateMenuDTO{Name: "Shirts", Slug: ptr("shirts"), ParentID: &mens.ID})
	repo.Create(ctx, model.CreateMenuDTO{Name: "Pants", Slug: ptr("pants"), ParentID: &mens.ID})

	repo.Create(ctx, model.CreateMenuDTO{Name: "Fiction", Slug: ptr("fiction"), ParentID: &books.ID})
	repo.Create(ctx, model.CreateMenuDTO{Name: "Non-Fiction", Slug: ptr("non-fiction"), ParentID: &books.ID})
	repo.Create(ctx, model.CreateMenuDTO{Name: "Educational", Slug: ptr("educational"), ParentID: &books.ID})

	repo.Create(ctx, model.CreateMenuDTO{Name: "Our Team", Slug: ptr("team"), ParentID: &about.ID})
	repo.Create(ctx, model.CreateMenuDTO{Name: "Careers", Slug: ptr("careers"), ParentID: &about.ID})

	_ = home
	_ = contact

	log.Println("✅ Seed data created!")
	log.Println("├── Home")
	log.Println("├── Products")
	log.Println("│   ├── Electronics → Laptops, Smartphones, Accessories")
	log.Println("│   ├── Clothing → Men's (Shirts, Pants), Women's")
	log.Println("│   └── Books → Fiction, Non-Fiction, Educational")
	log.Println("├── About Us → Our Team, Careers")
	log.Println("└── Contact")
}

func ptr(s string) *string { return &s }
