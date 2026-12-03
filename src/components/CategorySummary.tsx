import {
  CATEGORY_META,
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
} from '../types/expense';
import { formatRupees } from '../lib/format';
import type { CategoryTotalItem } from './CategoryBarChart';

interface CategorySummaryProps {
  data: CategoryTotalItem[];
  monthlyTotal: number;
}

export function CategorySummary({ data, monthlyTotal }: CategorySummaryProps) {
  const byCategory = new Map<ExpenseCategory, CategoryTotalItem>(
    data.map((item) => [item.category, item])
  );

  return (
    <section
      aria-label="Category spending summary"
      className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between h-full"
    >
      <div>
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-base font-semibold text-slate-900">
            Category Summary
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            Total: {formatRupees(monthlyTotal)}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          Breakdown across all four hostel categories
        </p>

        <ul className="mt-5 divide-y divide-slate-100">
          {EXPENSE_CATEGORIES.map((category) => {
            const item = byCategory.get(category) ?? {
              category,
              total: 0,
              count: 0,
            };
            const meta = CATEGORY_META[category];
            const sharePct =
              monthlyTotal > 0
                ? Math.round((item.total / monthlyTotal) * 100)
                : 0;

            return (
              <li key={category} className="py-3.5 first:pt-1 last:pb-1">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`w-2.5 h-2.5 rounded-sm shrink-0 ${meta.swatchClass}`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {category}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {item.count} {item.count === 1 ? 'entry' : 'entries'}
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        {sharePct}% of month
                      </p>
                    </div>
                  </div>

                  <span className="text-sm font-semibold text-slate-900 tabular-nums font-mono shrink-0">
                    {formatRupees(item.total)}
                  </span>
                </div>

                {/* Subtle proportion track */}
                <div className="mt-2.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${meta.barBgClass}`}
                    style={{ width: `${sharePct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
