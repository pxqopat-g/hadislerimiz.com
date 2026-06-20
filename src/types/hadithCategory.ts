export interface HadithCategory {
  id: number;
  name: string;
  slug: string;
  parent_id: number | null;
  created_at: string;
  children?: HadithCategory[];
}

export interface HadithCategoryTree extends HadithCategory {
  children: HadithCategoryTree[];
}