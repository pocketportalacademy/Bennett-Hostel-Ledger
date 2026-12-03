import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  CATEGORY_META,
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
} from '../types/expense';
import { formatDateHeader, formatRupees } from '../lib/format';

interface ExpenseListProps {
  expenses: Expense[];
  monthLabel: string;
  loading: boolean;
  onDeleteExpense: (expenseId: string) => Promise<void>;
}

export function ExpenseList({
  expenses,
  monthLabel,
  loading,
  onDeleteExpense,
}: ExpenseListProps) {
  const [selectedFilter, setSelectedFilter] = useState<'All' | ExpenseCategory>(
    'All'
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredExpenses =
    selectedFilter === 'All'
      ? expenses
      : expenses.filter((e) => e.category === selectedFilter);

  // Group by date (newest date first)
  const dateGroups = new Map<string, Expense[]>();
  const sorted = [...filteredExpenses].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAtMs - a.createdAtMs;
  });

  for (const exp of sorted) {
    const existingGroup = dateGroups.get(exp.date);
    if (existingGroup) {
      existingGroup.push(exp);
    } else {
      dateGroups.set(exp.date, [exp]);
    }
  }

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteExpense(id);
    } finally {
      setDeletingId((prev) => (prev === id ? null : prev));
    }
  };

  return (
    <section
      aria-label="Expenses grouped by date"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Expenses by Date
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {filteredExpenses.length}{' '}
            {filteredExpenses.length === 1 ? 'entry' : 'entries'} in{' '}
            {monthLabel}
          </p>
        </div>

        {/* Interactive category filter controls */}
        <div
          role="group"
          aria-label="Filter expenses by category"
          className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
        >
          {(['All', ...EXPENSE_CATEGORIES] as const).map((tab) => {
            const isActive = selectedFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setSelectedFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab === 'Entertainment & Others' ? 'Entertainment' : tab}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="py-6 space-y-4">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-11 bg-slate-100 rounded-lg animate-pulse"
            />
          ))}
        </div>
      ) : dateGroups.size === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            {selectedFilter === 'All'
              ? `No expenses logged for ${monthLabel}`
              : `No ${selectedFilter} expenses in ${monthLabel}`}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {selectedFilter === 'All'
              ? 'Use the form above to record your first hostel expense in ₹.'
              : 'Try switching back to All or add a new entry above.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {Array.from(dateGroups.entries()).map(([dateStr, items]) => {
            const dayTotal = items.reduce((sum, item) => sum + item.amount, 0);
            return (
              <div key={dateStr} className="py-4 first:pt-4 last:pb-0">
                <div className="flex items-center justify-between gap-4 mb-2">
                  <h3 className="text-xs font-semibold text-slate-500 tracking-wide">
                    {formatDateHeader(dateStr)}
                  </h3>
                  <span className="text-xs font-medium text-slate-700 tabular-nums">
                    Day total: {formatRupees(dayTotal)}
                  </span>
                </div>

                <ul className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const meta = CATEGORY_META[item.category];
                    const timeStr =
                      item.createdAtMs > 0
                        ? new Date(item.createdAtMs).toLocaleTimeString(
                            'en-IN',
                            {
                              hour: '2-digit',
                              minute: '2-digit',
                            }
                          )
                        : null;

                    return (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-4 py-2.5 min-h-[44px] hover:bg-slate-50/70 -mx-2 px-2 rounded-lg transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            aria-hidden="true"
                            className={`w-2.5 h-2.5 rounded-sm shrink-0 ${meta.swatchClass}`}
                          />
                          <div className="flex items-center gap-2 min-w-0 text-sm">
                            <span className="font-medium text-slate-900 truncate">
                              {item.category}
                            </span>
                            {timeStr && (
                              <>
                                <span
                                  className="text-slate-300 shrink-0"
                                  aria-hidden="true"
                                >
                                  ·
                                </span>
                                <span className="text-xs text-slate-400 tabular-nums shrink-0">
                                  {timeStr}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-sm font-semibold text-slate-900 tabular-nums font-mono">
                            {formatRupees(item.amount)}
                          </span>
                          <button
                            type="button"
                            disabled={deletingId === item.id}
                            onClick={() => handleDelete(item.id)}
                            aria-label={`Delete ${item.category} expense of ${formatRupees(item.amount)}`}
                            className="w-9 h-9 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
