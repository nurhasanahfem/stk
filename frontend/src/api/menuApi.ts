import axios from 'axios';
import type { Menu, CreateMenuDto, UpdateMenuDto, MoveMenuDto } from '../types/menu';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: `${API_BASE}/menus`,
  headers: { 'Content-Type': 'application/json' },
});

export const menuApi = {
  /** Get the full menu tree */
  async getTree(): Promise<Menu[]> {
    const { data } = await api.get<Menu[]>('/');
    return data;
  },

  /** Get root-level menu items */
  async getRoots(): Promise<Menu[]> {
    const { data } = await api.get<Menu[]>('/roots');
    return data;
  },

  /** Get a single menu item */
  async getOne(id: string): Promise<Menu> {
    const { data } = await api.get<Menu>(`/${id}`);
    return data;
  },

  /** Get subtree rooted at id */
  async getSubtree(id: string): Promise<Menu> {
    const { data } = await api.get<Menu>(`/${id}/subtree`);
    return data;
  },

  /** Create a new menu item */
  async create(dto: CreateMenuDto): Promise<Menu> {
    const { data } = await api.post<Menu>('/', dto);
    return data;
  },

  /** Update a menu item */
  async update(id: string, dto: UpdateMenuDto): Promise<Menu> {
    const { data } = await api.put<Menu>(`/${id}`, dto);
    return data;
  },

  /** Delete a menu item */
  async remove(id: string): Promise<void> {
    await api.delete(`/${id}`);
  },

  /** Move a menu item to a different parent/position */
  async move(id: string, dto: MoveMenuDto): Promise<Menu> {
    const { data } = await api.patch<Menu>(`/${id}/move`, dto);
    return data;
  },

  /** Reorder within same level */
  async reorder(id: string, newOrder: number): Promise<Menu> {
    const { data } = await api.patch<Menu>(`/${id}/reorder`, { newOrder });
    return data;
  },
};
