export interface Subcategory {
  name: string;
  slug: string;
  items?: string[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  badge?: string;
  subcategories?: {
    heading: string;
    items: { name: string; slug: string }[];
  }[];
}

/**
 * Permanently empty: Categories are only added dynamically
 * when items with new categories are added by sellers.
 */
export const CATEGORIES: Category[] = [];
