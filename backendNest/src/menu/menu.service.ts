import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { TreeRepository, IsNull } from 'typeorm';
import { Menu } from './entities/menu.entity';
import { CreateMenuDto } from './dto/create-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { MoveMenuDto } from './dto/move-menu.dto';

@Injectable()
export class MenuService {
  constructor(
    @InjectRepository(Menu)
    private readonly menuRepo: TreeRepository<Menu>,
  ) {}

  async findAll(): Promise<Menu[]> {
    return this.menuRepo.findTrees();
  }

  async findOne(id: string): Promise<Menu> {
    const menu = await this.menuRepo.findOne({
      where: { id },
      relations: ['parent', 'children'],
    });
    if (!menu) {
      throw new NotFoundException(`Menu with ID "${id}" not found`);
    }
    return menu;
  }

  async findRoots(): Promise<Menu[]> {
    return this.menuRepo.findTrees({ depth: 1 });
  }

  async findSubtree(id: string): Promise<Menu> {
    const parent = await this.menuRepo.findOne({ where: { id } });
    if (!parent) {
      throw new NotFoundException(`Menu with ID "${id}" not found`);
    }
    return this.menuRepo.findDescendantsTree(parent);
  }

  async create(dto: CreateMenuDto): Promise<Menu> {
    const menu = this.menuRepo.create({
      name: dto.name,
      slug: dto.slug || null,
      order: dto.order ?? 0,
      isActive: dto.isActive ?? true,
    });

    if (dto.parentId) {
      const parent = await this.menuRepo.findOne({
        where: { id: dto.parentId },
      });
      if (!parent) {
        throw new NotFoundException(
          `Parent menu with ID "${dto.parentId}" not found`,
        );
      }
      menu.parent = parent;
      menu.depth = parent.depth + 1;
      menu.parentId = parent.id;
    } else {
      menu.depth = 0;
    }

    const saved = await this.menuRepo.save(menu);
    return this.findOne(saved.id);
  }

  async update(id: string, dto: UpdateMenuDto): Promise<Menu> {
    const menu = await this.menuRepo.findOne({ where: { id } });
    if (!menu) {
      throw new NotFoundException(`Menu with ID "${id}" not found`);
    }

    if (dto.name !== undefined) menu.name = dto.name;
    if (dto.slug !== undefined) menu.slug = dto.slug;
    if (dto.order !== undefined) menu.order = dto.order;
    if (dto.isActive !== undefined) menu.isActive = dto.isActive;

    if (dto.parentId !== undefined) {
      if (dto.parentId === null) {
        menu.parent = null;
        menu.parentId = null;
        menu.depth = 0;
      } else if (dto.parentId !== menu.parentId) {
        if (dto.parentId === id) {
          throw new BadRequestException('A menu item cannot be its own parent');
        }
        const isDescendant = await this.isDescendantOf(dto.parentId, id);
        if (isDescendant) {
          throw new BadRequestException(
            'Cannot set a descendant as parent (circular reference)',
          );
        }

        const newParent = await this.menuRepo.findOne({
          where: { id: dto.parentId },
        });
        if (!newParent) {
          throw new NotFoundException(
            `Parent menu with ID "${dto.parentId}" not found`,
          );
        }
        menu.parent = newParent;
        menu.parentId = newParent.id;
        menu.depth = newParent.depth + 1;
        await this.updateDescendantDepths(menu);
      }
    }

    await this.menuRepo.save(menu);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const menu = await this.menuRepo.findOne({
      where: { id },
      relations: ['children'],
    });
    if (!menu) {
      throw new NotFoundException(`Menu with ID "${id}" not found`);
    }
    await this.menuRepo.remove(menu);
  }

  async move(id: string, dto: MoveMenuDto): Promise<Menu> {
    const menu = await this.menuRepo.findOne({
      where: { id },
      relations: ['parent', 'children'],
    });
    if (!menu) {
      throw new NotFoundException(`Menu with ID "${id}" not found`);
    }

    if (dto.newParentId === id) {
      throw new BadRequestException('A menu item cannot be its own parent');
    }

    if (dto.newParentId) {
      const isDescendant = await this.isDescendantOf(dto.newParentId, id);
      if (isDescendant) {
        throw new BadRequestException(
          'Cannot move item under its own descendant',
        );
      }
    }

    if (dto.newParentId !== undefined) {
      if (dto.newParentId === null) {
        menu.parent = null;
        menu.parentId = null;
        menu.depth = 0;
      } else if (dto.newParentId !== menu.parentId) {
        const newParent = await this.menuRepo.findOne({
          where: { id: dto.newParentId },
        });
        if (!newParent) {
          throw new NotFoundException(
            `Parent menu with ID "${dto.newParentId}" not found`,
          );
        }
        menu.parent = newParent;
        menu.parentId = newParent.id;
        menu.depth = newParent.depth + 1;
      }
    }

    menu.order = dto.newOrder;
    await this.reorderSiblings(menu);
    await this.menuRepo.save(menu);
    await this.updateDescendantDepths(menu);
    return this.findOne(id);
  }

  async reorder(id: string, newOrder: number): Promise<Menu> {
    const menu = await this.menuRepo.findOne({
      where: { id },
      relations: ['parent'],
    });
    if (!menu) {
      throw new NotFoundException(`Menu with ID "${id}" not found`);
    }

    menu.order = newOrder;
    await this.reorderSiblings(menu);
    await this.menuRepo.save(menu);
    return this.findOne(id);
  }

  // ─── Private Helpers ───────────────────────────────

  private async isDescendantOf(
    descendantId: string,
    ancestorId: string,
  ): Promise<boolean> {
    const ancestor = await this.menuRepo.findOne({
      where: { id: ancestorId },
    });
    if (!ancestor) return false;

    const descendants = await this.menuRepo.findDescendants(ancestor);
    return descendants.some((d) => d.id === descendantId);
  }

  private async reorderSiblings(menu: Menu): Promise<void> {
    const siblings = await this.menuRepo.find({
      where: menu.parentId
        ? { parentId: menu.parentId }
        : { parentId: IsNull() },
      order: { order: 'ASC' },
    });

    const filtered = siblings.filter((s) => s.id !== menu.id);
    filtered.splice(menu.order, 0, menu);

    for (let i = 0; i < filtered.length; i++) {
      if (filtered[i].order !== i) {
        filtered[i].order = i;
      }
    }

    await this.menuRepo.save(filtered);
  }

  private async updateDescendantDepths(menu: Menu): Promise<void> {
    const descendants = await this.menuRepo.findDescendants(menu, {
      relations: ['parent'],
    });

    const depthMap = new Map<string, number>();
    depthMap.set(menu.id, menu.depth);

    let changed = true;
    while (changed) {
      changed = false;
      for (const desc of descendants) {
        if (depthMap.has(desc.id)) continue;
        if (!desc.parent) {
          depthMap.set(desc.id, 0);
          changed = true;
        } else if (depthMap.has(desc.parent.id)) {
          const newDepth = depthMap.get(desc.parent.id)! + 1;
          depthMap.set(desc.id, newDepth);
          if (desc.depth !== newDepth) {
            desc.depth = newDepth;
            changed = true;
          }
        }
      }
    }

    const toUpdate = descendants.filter((d) => depthMap.has(d.id));
    if (toUpdate.length > 0) {
      await this.menuRepo.save(toUpdate);
    }
  }
}