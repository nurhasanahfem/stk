import { NestFactory } from '@nestjs/core';
import * as mysql from 'mysql2/promise';
import { AppModule } from './app.module';
import { MenuService } from './menu/menu.service';

const createDb = process.argv.includes('--create-db');

async function ensureDatabase() {
  const host = process.env.DB_HOST || 'localhost';
  const port = parseInt(process.env.DB_PORT || '3306', 10);
  const user = process.env.DB_USERNAME || 'root';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_DATABASE || 'stk_menu_tree';

  // Connect without specifying a database to create it if needed
  const conn = await mysql.createConnection({ host, port, user, password });
  await conn.execute(
    `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  console.log(`✅ Database "${database}" ensured`);
  await conn.end();
}

async function bootstrap() {
  // Only create database when --create-db flag is passed
  if (createDb) {
    await ensureDatabase();
  }

  const app = await NestFactory.createApplicationContext(AppModule);
  const menuService = app.get(MenuService);

  console.log('🌱 Seeding database...');

  // Root items
  const home = await menuService.create({ name: 'Home', slug: 'home' });
  const products = await menuService.create({ name: 'Products', slug: 'products' });
  const about = await menuService.create({ name: 'About Us', slug: 'about' });
  const contact = await menuService.create({ name: 'Contact', slug: 'contact' });

  // Children under Products
  const electronics = await menuService.create({ name: 'Electronics', slug: 'electronics', parentId: products.id });
  const clothing = await menuService.create({ name: 'Clothing', slug: 'clothing', parentId: products.id });
  const books = await menuService.create({ name: 'Books', slug: 'books', parentId: products.id });

  // Children under Electronics
  await menuService.create({ name: 'Laptops', slug: 'laptops', parentId: electronics.id });
  await menuService.create({ name: 'Smartphones', slug: 'smartphones', parentId: electronics.id });
  await menuService.create({ name: 'Accessories', slug: 'accessories', parentId: electronics.id });

  // Children under Clothing
  const mens = await menuService.create({ name: "Men's", slug: 'mens', parentId: clothing.id });
  await menuService.create({ name: "Women's", slug: 'womens', parentId: clothing.id });

  // Children under Men's
  await menuService.create({ name: 'Shirts', slug: 'shirts', parentId: mens.id });
  await menuService.create({ name: 'Pants', slug: 'pants', parentId: mens.id });

  // Children under Books
  await menuService.create({ name: 'Fiction', slug: 'fiction', parentId: books.id });
  await menuService.create({ name: 'Non-Fiction', slug: 'non-fiction', parentId: books.id });
  await menuService.create({ name: 'Educational', slug: 'educational', parentId: books.id });

  // Children under About
  await menuService.create({ name: 'Our Team', slug: 'team', parentId: about.id });
  await menuService.create({ name: 'Careers', slug: 'careers', parentId: about.id });

  console.log('✅ Seed data created successfully!');
  console.log('');
  console.log('Tree structure:');
  console.log('├── Home');
  console.log('├── Products');
  console.log('│   ├── Electronics');
  console.log('│   │   ├── Laptops');
  console.log('│   │   ├── Smartphones');
  console.log('│   │   └── Accessories');
  console.log('│   ├── Clothing');
  console.log('│   │   ├── Men\'s');
  console.log('│   │   │   ├── Shirts');
  console.log('│   │   │   └── Pants');
  console.log('│   │   └── Women\'s');
  console.log('│   └── Books');
  console.log('│       ├── Fiction');
  console.log('│       ├── Non-Fiction');
  console.log('│       └── Educational');
  console.log('├── About Us');
  console.log('│   ├── Our Team');
  console.log('│   └── Careers');
  console.log('└── Contact');

  await app.close();
}

bootstrap();
