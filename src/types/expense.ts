export const EXPENSE_CATEGORIES = [
  'Food',
  'Hostel',
  'Books',
  'Entertainment & Others',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface Expense {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
  amount: number;
  createdAtMs: number;
}

export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const MAX_EXPENSE_AMOUNT = 10_000_000;

export interface CategoryMeta {
  label: ExpenseCategory;
  shortLabel: string;
  color: string;
  hoverColor: string;
  barBgClass: string;
  swatchClass: string;
  hint: string;
}

export const CATEGORY_META: Record<ExpenseCategory, CategoryMeta> = {
  Food: {
    label: 'Food',
    shortLabel: 'Food',
    color: '#059669',
    hoverColor: '#047857',
    barBgClass: 'bg-emerald-600',
    swatchClass: 'bg-emerald-600',
    hint: 'Mess extras, Maggi point, canteen & cafes',
  },
  Hostel: {
    label: 'Hostel',
    shortLabel: 'Hostel',
    color: '#2563eb',
    hoverColor: '#1d4ed8',
    barBgClass: 'bg-blue-600',
    swatchClass: 'bg-blue-600',
    hint: 'Laundry, room supplies, utilities & essentials',
  },
  Books: {
    label: 'Books',
    shortLabel: 'Books',
    color: '#d97706',
    hoverColor: '#b45309',
    barBgClass: 'bg-amber-600',
    swatchClass: 'bg-amber-600',
    hint: 'Textbooks, stationery, printouts & lab records',
  },
  'Entertainment & Others': {
    label: 'Entertainment & Others',
    shortLabel: 'Entertainment',
    color: '#4f46e5',
    hoverColor: '#4338ca',
    barBgClass: 'bg-indigo-600',
    swatchClass: 'bg-indigo-600',
    hint: 'Outings, movies, subscriptions & campus events',
  },
};
