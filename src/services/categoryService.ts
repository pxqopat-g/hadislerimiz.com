import { apiGet } from '../lib/apiClient';
import type { Category, CategoryGroup } from '../types/api';

export type { Category, CategoryGroup };

function firstLetter(name: string): string {
  return name.trim().toLocaleUpperCase('tr').charAt(0);
}

function filterGroups(
  groups: CategoryGroup[],
  search: string,
  letter: string
): CategoryGroup[] {
  const q = search.trim().toLocaleLowerCase('tr');

  if (q) {
    return groups
      .map((group) => ({
        ...group,
        children: (group.children ?? []).filter(
          (c) =>
            c.name.toLocaleLowerCase('tr').includes(q) ||
            group.name.toLocaleLowerCase('tr').includes(q)
        ),
      }))
      .filter(
        (group) =>
          (group.children ?? []).length > 0 ||
          group.name.toLocaleLowerCase('tr').includes(q)
      );
  }

  if (letter) {
    return groups
      .map((group) => ({
        ...group,
        children: (group.children ?? []).filter(
          (c) => firstLetter(c.name) === letter
        ),
      }))
      .filter(
        (group) =>
          (group.children ?? []).length > 0 || firstLetter(group.name) === letter
      );
  }

  return groups;
}

function countVisibleCategories(groups: CategoryGroup[]): number {
  return groups.reduce((sum, group) => sum + (group.children ?? []).length, 0);
}

export async function getCategories(): Promise<Category[]> {
  const data = await apiGet<{ categories: Category[] }>('/categories');
  return data.categories;
}

export async function getCategoriesGrouped(
  search = '',
  letter = ''
): Promise<{ groups: CategoryGroup[]; total: number }> {
  const data = await apiGet<{ groups: CategoryGroup[] }>('/categories/grouped');
  const groups = filterGroups(data.groups ?? [], search, letter);
  return { groups, total: countVisibleCategories(groups) };
}

export async function getCategoryById(id: number): Promise<Category | null> {
  const categories = await getCategories();
  return categories.find((c) => c.id === id) ?? null;
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const categories = await getCategories();
  return categories.find((c) => c.slug === slug) ?? null;
}

export async function getSubcategories(parentId: number): Promise<Category[]> {
  const categories = await getCategories();
  return categories.filter((c) => c.parent_id === parentId);
}

export function categoryPath(slug: string): string {
  return `/hadisler/kategori/${slug}`;
}
