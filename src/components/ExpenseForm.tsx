import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  DATE_REGEX,
  EXPENSE_CATEGORIES,
  MAX_EXPENSE_AMOUNT,
  type ExpenseCategory,
} from '../types/expense';
import { getTodayDateString } from '../lib/format';

interface ExpenseFormProps {
  onAddExpense: (payload: {
    date: string;
    category: ExpenseCategory;
    amount: number;
  }) => Promise<void>;
}

export function ExpenseForm({ onAddExpense }: ExpenseFormProps) {
  const [date, setDate] = useState<string>(getTodayDateString);
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [amountInput, setAmountInput] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!DATE_REGEX.test(date)) {
      setError('Please choose a valid date.');
      return;
    }

    if (!EXPENSE_CATEGORIES.includes(category)) {
      setError('Please select a valid category.');
      return;
    }

    const parsedAmount = Number(amountInput);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Enter an amount greater than ₹0.');
      return;
    }
    if (parsedAmount > MAX_EXPENSE_AMOUNT) {
      setError('Amount cannot exceed ₹1,00,00,000.');
      return;
    }

    // Round to 2 decimals max to keep currency clean
    const cleanAmount = Math.round(parsedAmount * 100) / 100;

    setSubmitting(true);
    try {
      await onAddExpense({
        date,
        category,
        amount: cleanAmount,
      });
      setAmountInput('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save expense. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Add expense"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <h2 className="text-base font-semibold text-slate-900">
          Add Expense
        </h2>
        <span className="text-xs text-slate-500">All amounts in ₹ INR</span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end"
      >
        <div className="lg:col-span-3">
          <label
            htmlFor="expense-date"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Date
          </label>
          <input
            id="expense-date"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full h-11 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-colors"
          />
        </div>

        <div className="lg:col-span-4">
          <label
            htmlFor="expense-category"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Category
          </label>
          <select
            id="expense-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            className="w-full h-11 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-colors"
          >
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <label
            htmlFor="expense-amount"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Amount (₹)
          </label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-medium text-slate-500"
            >
              ₹
            </span>
            <input
              id="expense-amount"
              type="number"
              inputMode="decimal"
              min="0.01"
              max={MAX_EXPENSE_AMOUNT}
              step="any"
              required
              placeholder="0"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className="w-full h-11 pl-8 pr-3.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-colors"
            />
          </div>
        </div>

        <div className="lg:col-span-2">
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{submitting ? 'Saving...' : 'Add Expense'}</span>
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
