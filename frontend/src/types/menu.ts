export interface Menu {
  id: string;
  name: string;
  slug: string | null;
  order: number;
  depth: number;
  isActive: boolean;
  parent: Menu | null;
  parentId: string | null;
  children: Menu[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateMenuDto {
  name: string;
  slug?: string;
  parentId?: string | null;
  order?: number;
  isActive?: boolean;
}

export interface UpdateMenuDto {
  name?: string;
  slug?: string;
  parentId?: string | null;
  order?: number;
  isActive?: boolean;
}

export interface MoveMenuDto {
  newParentId?: string | null;
  newOrder: number;
}
