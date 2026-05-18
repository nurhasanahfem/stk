import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  Tree,
  TreeParent,
  TreeChildren,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

@Entity('menus')
@Tree('materialized-path')
export class Menu {
  @ApiProperty({ example: 'd3f8e1a2-4b5c-4e7d-9a1f-3c8d5e2b6a9f' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'Home', description: 'Menu item name' })
  @Column({ length: 255 })
  name: string;

  @ApiPropertyOptional({ example: 'home', description: 'Optional slug/identifier' })
  @Column({ type: 'varchar', length: 255, nullable: true })
  slug: string | null;

  @ApiPropertyOptional({ example: 0, description: 'Sort order within the same level' })
  @Column({ type: 'int', default: 0 })
  order: number;

  @ApiPropertyOptional({ example: 0, description: 'Depth in the hierarchy (0 = root)' })
  @Column({ type: 'int', default: 0 })
  depth: number;

  @ApiPropertyOptional({ example: true, description: 'Whether this menu item is active' })
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @ApiPropertyOptional({
    type: () => Menu,
    description: 'Parent menu item',
    nullable: true,
  })
  @TreeParent({ onDelete: 'SET NULL' })
  parent: Menu | null;

  @ApiPropertyOptional({ type: () => [Menu], description: 'Child menu items' })
  @TreeChildren()
  children: Menu[];

  @ApiPropertyOptional({ description: 'Parent menu item ID' })
  @Column({ type: 'varchar', nullable: true })
  parentId: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
