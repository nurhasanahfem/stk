# STK Fullstack Menu Tree System

A fullstack application implementing a hierarchical menu tree system with CRUD operations, unlimited nesting depth, drag-and-drop reordering, and API documentation.

## Tech Stack

| Layer    | Technology                       |
| -------- | -------------------------------- |
| Backend  | NestJS + TypeORM + PostgreSQL    |
| Frontend | React + TypeScript + Vite        |
| API Docs | Swagger / OpenAPI                |

## Project Structure

```
stk/
├── backend/          # NestJS API
│   ├── src/
│   │   ├── menu/     # Menu module (entity, service, controller, DTOs)
│   │   ├── app.module.ts
│   │   ├── main.ts
│   │   └── seed.ts   # Database seed script
│   └── .env
├── frontend/         # React SPA
│   ├── src/
│   │   ├── api/      # API client (axios)
│   │   ├── components/ # MenuTree, MenuTreeNode, AddMenuDialog, CSS
│   │   ├── types/    # TypeScript types
│   │   └── App.tsx
│   └── .env
└── README.md
```

## Getting Started

### Prerequisites

- Node.js ≥ 20
- PostgreSQL (default: `localhost:5432`)

### 1. Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE stk_menu_tree;
```

Or update `backend/.env` with your database credentials.

### 2. Backend

```bash
cd backend
npm install
npm run start:dev
```

The server starts at **http://localhost:3000** with:
- API: `http://localhost:3000/menus`
- Swagger docs: `http://localhost:3000/api/docs`

#### Seed Demo Data

```bash
cd backend
npm run seed
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend starts at **http://localhost:5173** (Vite default).

## API Endpoints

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
- ✅ Unlimited nesting depth (hierarchical tree)
- ✅ Input validation (class-validator)
- ✅ Error handling with proper HTTP status codes
- ✅ Swagger/OpenAPI documentation
- ✅ PostgreSQL with auto-sync schema

### Bonus
- ✅ Reorder menu items within the same level (`PATCH /menus/:id/reorder`)
- ✅ Move menu items between different parents (`PATCH /menus/:id/move`)
- ✅ Circular reference prevention
- ✅ Drag & Drop UI (frontend)
- ✅ Inline expand/collapse tree view
- ✅ Seed script with demo data

### Validation
- Name is required
- Parent must exist
- Cannot set self as parent (circular reference check)
- Cannot set descendant as parent
- UUID validation on path parameters
- Whitelist + forbid unknown properties on DTOs
