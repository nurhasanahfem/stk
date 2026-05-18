# STK Fullstack Menu Tree System

A fullstack application implementing a hierarchical menu tree system with CRUD operations, unlimited nesting depth, drag-and-drop reordering, and API documentation. **Two backend implementations** are provided — pick either one.

## Tech Stack

| Layer          | Technology                                                 |
| -------------- | ---------------------------------------------------------- |
| Backend A      | NestJS + TypeORM + MySQL (Swagger docs)                    |
| Backend B      | Go + chi + database/sql + MySQL                           |
| Frontend       | React + TypeScript + Vite                                  |

## Project Structure

```
stk/
├── backendNest/      # 🅰️ NestJS API (TypeScript) — runs on :3000
│   ├── src/menu/     # Entity, Service, Controller, DTOs
│   ├── src/seed.ts   # Seed script
│   └── .env
├── backendGolang/    # 🅱️ Go API — runs on :3001
│   ├── internal/
│   │   ├── model/    # Menu struct & DTOs
│   │   ├── repository/ # SQL with recursive CTEs
│   │   ├── handler/  # HTTP handlers (chi)
│   │   ├── router/   # chi router + middleware
│   │   ├── config/   # Env config
│   │   └── database/ # MySQL connection + migrations
│   ├── cmd/seed/     # Seed script
│   ├── main.go
│   └── .env
├── frontend/         # React SPA (Vite) — runs on :5173
│   ├── src/
│   │   ├── api/      # Axios client
│   │   ├── components/ # MenuTree, MenuTreeNode, AddMenuDialog
│   │   └── types/    # TypeScript types
│   └── .env
└── README.md
```

## Getting Started

### Prerequisites

- Node.js ≥ 20
- Go ≥ 1.22 (for backendGolang)
- MySQL 8+ (default: `localhost:3306`)

### 1. Database Setup

```sql
CREATE DATABASE stk_menu_tree CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Or let the seed script create it for you (see step 2).

### 2. Backend (pick one)

#### Option A: NestJS (`:3000`)

```bash
cd backendNest
npm install
npm run start:dev       # → http://localhost:3000

# Seed tables & data only (database must already exist)
npm run seed

# Or: create database + seed tables & data
npm run seedWithDB
```

Swagger docs at **http://localhost:3000/api/docs**

#### Option B: Go (`:3001`)

```bash
cd backendGolang
go run main.go          # → http://localhost:3001

# Seed tables & data only (database must already exist)
go run cmd/seed/main.go

# Or: create database + seed tables & data
go run cmd/seed/main.go -create-db
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev             # → http://localhost:5173
```

By default the frontend points to the NestJS backend (`:3000`). To switch to Go, set `VITE_API_URL=http://localhost:3001` in `frontend/.env`.

## API Endpoints (same for both backends)

| Method   | Endpoint                | Description                              |
| -------- | ----------------------- | ---------------------------------------- |
| `GET`    | `/menus`                | Full menu tree                           |
| `GET`    | `/menus/roots`          | Root-level items only                    |
| `GET`    | `/menus/:id`            | Single menu item (with children)         |
| `GET`    | `/menus/:id/subtree`    | Subtree rooted at `:id`                  |
| `POST`   | `/menus`                | Create a new menu item                   |
| `PUT`    | `/menus/:id`            | Update a menu item                       |
| `DELETE` | `/menus/:id`            | Delete a menu item (and all descendants) |
| `PATCH`  | `/menus/:id/move`       | **Bonus** - Move to different parent     |
| `PATCH`  | `/menus/:id/reorder`    | **Bonus** - Reorder within same level    |

## Features

### Core
- ✅ Full CRUD for menu items
- ✅ Unlimited nesting depth (recursive CTE / materialized-path)
- ✅ Input validation
- ✅ Error handling with proper HTTP status codes
- ✅ Swagger/OpenAPI docs (NestJS only)
- ✅ MySQL with auto-migrations

### Bonus
- ✅ Reorder within same level
- ✅ Move between different parents
- ✅ Circular reference prevention
- ✅ Drag & Drop UI (frontend)
- ✅ Expand/collapse tree view
- ✅ Seed scripts with demo data (both backends)
