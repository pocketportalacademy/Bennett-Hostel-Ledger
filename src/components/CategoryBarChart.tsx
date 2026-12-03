import { useState } from 'react';
import {
  CATEGORY_META,
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
} from '../types/expense';
import { formatCompactRupees, formatRupees } from '../lib/format';

export interface CategoryTotalItem {
  category: ExpenseCategory;
  total: number;
  count: number;
}

interface CategoryBarChartProps {
  data: CategoryTotalItem[];
  monthlyTotal: number;
}

function getNiceCeiling(maxVal: number): number {
  if (maxVal <= 0) return 1000;
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
  const normalized = maxVal / magnitude;
  let niceFactor = 1;
  if (normalized <= 1) niceFactor = 1;
  else if (normalized <= 2) niceFactor = 2;
  else if (normalized <= 2.5) niceFactor = 2.5;
  else if (normalized <= 5) niceFactor = 5;
  else niceFactor = 10;
  return niceFactor * magnitude;
}

export function CategoryBarChart({
  data,
  monthlyTotal,
}: CategoryBarChartProps) {
  const [hoveredCategory, setHoveredCategory] =
    useState<ExpenseCategory | null>(null);

  const maxCategorySpend = Math.max(...data.map((d) => d.total), 0);
  const ceiling = getNiceCeiling(maxCategorySpend * 1.15);
  const ticks = [ceiling, ceiling * 0.75, ceiling * 0.5, ceiling * 0.25, 0];

  const activeItem =
    hoveredCategory !== null
      ? data.find((d) => d.category === hoveredCategory) ?? null
      : null;

  return (
    <section
      aria-label="Spending by category bar chart"
      className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between h-full"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Spending by Category
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Monthly comparison across all four hostel categories
          </p>
        </div>
        <div className="text-right min-h-[36px] flex flex-col justify-center">
          {activeItem ? (
            <div className="text-xs text-slate-600 tabular-nums">
              <span className="font-medium text-slate-900">
                {activeItem.category}
              </span>
              <span className="mx-1.5 text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="font-semibold text-slate-900 font-mono">
                {formatRupees(activeItem.total)}
              </span>
              {monthlyTotal > 0 && (
                <>
                  <span className="mx-1.5 text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    {Math.round((activeItem.total / monthlyTotal) * 100)}%
                  </span>
                </>
              )}
            </div>
          ) : (
            <span className="text-xs text-slate-400">
              Hover a bar for details
            </span>
          )}
        </div>
      </div>

      {maxCategorySpend === 0 ? (
        <div className="mt-6 h-64 flex flex-col items-center justify-center border border-dashed border-slate-200 rounded-lg px-4 text-center">
          <p className="text-sm font-medium text-slate-700">
            No spending recorded yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Add an expense above to compare Food, Hostel, Books, and
            Entertainment &amp; Others.
          </p>
        </div>
      ) : (
        <div className="mt-8 flex-1 flex flex-col justify-end">
          <div className="flex">
            {/* Y-axis labels aligned 1:1 with the h-56 plot area */}
            <div className="w-14 pr-2.5 h-56 flex flex-col justify-between text-right text-[11px] font-mono text-slate-400 tabular-nums select-none">
              {ticks.map((tick, idx) => (
                <span key={idx} className="leading-none -translate-y-1/2 first:translate-y-0 last:translate-y-0">
                  {formatCompactRupees(tick)}
                </span>
              ))}
            </div>

            {/* Plot area + X-axis */}
            <div className="flex-1 flex flex-col">
              <div className="relative h-56">
                {/* Horizontal gridlines */}
                {ticks.map((tick, idx) => {
                  const topPct = (idx / (ticks.length - 1)) * 100;
                  return (
                    <div
                      key={tick}
                      style={{ top: `${topPct}%` }}
                      className={`absolute inset-x-0 border-t ${
                        idx === ticks.length - 1
                          ? 'border-slate-200'
                          : 'border-dashed border-slate-100'
                      }`}
                    />
                  );
                })}

                {/* Bars */}
                <div className="relative z-10 h-full grid grid-cols-4 gap-3 sm:gap-6 px-2 sm:px-4 items-end">
                  {EXPENSE_CATEGORIES.map((category) => {
                    const item = data.find((d) => d.category === category) ?? {
                      category,
                      total: 0,
                      count: 0,
                    };
                    const meta = CATEGORY_META[category];
                    const heightPct =
                      ceiling > 0 ? (item.total / ceiling) * 100 : 0;
                    const displayHeightPct =
                      item.total > 0 ? Math.max(heightPct, 2) : 0;
                    const isDimmed =
                      hoveredCategory !== null && hoveredCategory !== category;

                    return (
                      <div
                        key={category}
                        className="relative h-full flex items-end justify-center"
                        onMouseEnter={() => setHoveredCategory(category)}
                        onMouseLeave={() => setHoveredCategory(null)}
                      >
                        <button
                          type="button"
                          onFocus={() => setHoveredCategory(category)}
                          onBlur={() => setHoveredCategory(null)}
                          aria-label={`${category}: ${formatRupees(item.total)} across ${item.count} entries`}
                          style={{
                            height: `${displayHeightPct}%`,
                            backgroundColor:
                              item.total === 0 ? '#e2e8f0' : meta.color,
                          }}
                          className={`relative w-full max-w-[56px] rounded-t-md transition-opacity duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
                            item.total === 0 ? 'min-h-[2px]' : ''
                          } ${isDimmed ? 'opacity-40' : 'opacity-100'}`}
                        >
                          <span
                            className={`pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 text-[11px] sm:text-xs font-medium tabular-nums font-mono whitespace-nowrap transition-opacity duration-150 ${
                              item.total === 0
                                ? 'text-slate-400'
                                : isDimmed
                                ? 'text-slate-400'
                                : 'text-slate-800'
                            }`}
                          >
                            {formatRupees(item.total)}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* X-axis category labels */}
              <div className="pt-2.5 grid grid-cols-4 gap-3 sm:gap-6 px-2 sm:px-4 text-center">
                {EXPENSE_CATEGORIES.map((category) => {
                  const meta = CATEGORY_META[category];
                  return (
                    <span
                      key={category}
                      title={category}
                      className="text-xs font-medium text-slate-600 truncate"
                    >
                      <span className="sm:hidden">{meta.shortLabel}</span>
                      <span className="hidden sm:inline">{category}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
