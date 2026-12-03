import { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { ChevronLeft, ChevronRight, LogOut } from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import {
  formatMonthLabel,
  formatRupees,
  getDaysInMonth,
  getMonthKey,
  getTodayDateString,
  shiftMonthKey,
} from './lib/format';
import {
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
} from './types/expense';
import { ExpenseForm } from './components/ExpenseForm';
import { CategorySummary } from './components/CategorySummary';
import {
  CategoryBarChart,
  type CategoryTotalItem,
} from './components/CategoryBarChart';
import { ExpenseList } from './components/ExpenseList';

function GoogleMark() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expensesLoading, setExpensesLoading] = useState(true);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const currentMonthKey = useMemo(() => getMonthKey(getTodayDateString()), []);
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setExpenses([]);
        setExpensesLoading(false);
        return;
      }

      if (!nextUser.emailVerified) {
        setAuthError(
          'Your Google account email must be verified to sync expenses.'
        );
        setExpensesLoading(false);
        return;
      }

      setAuthError(null);
      const email = (nextUser.email || '').trim().slice(0, 254);
      const displayName = (
        nextUser.displayName ||
        email.split('@')[0] ||
        'Bennett Student'
      )
        .trim()
        .slice(0, 120);

      if (email.length >= 3 && displayName.length >= 1) {
        try {
          await setDoc(doc(db, 'users', nextUser.uid), {
            uid: nextUser.uid,
            email,
            displayName,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          try {
            handleFirestoreError(
              error,
              OperationType.WRITE,
              `users/${nextUser.uid}`
            );
          } catch (wrapped) {
            setFatalError(wrapped as Error);
          }
        }
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      return;
    }

    setExpensesLoading(true);
    const q = query(
      collection(db, 'expenses'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: Expense[] = snapshot.docs.map((docSnap) => {
          const raw = docSnap.data();
          const createdAt = raw.createdAt as Timestamp | undefined;
          return {
            id: docSnap.id,
            userId: String(raw.userId ?? ''),
            date: String(raw.date ?? ''),
            category: raw.category as ExpenseCategory,
            amount: Number(raw.amount ?? 0),
            createdAtMs: createdAt?.toMillis ? createdAt.toMillis() : 0,
          };
        });
        setExpenses(items);
        setExpensesLoading(false);
      },
      (error) => {
        setExpensesLoading(false);
        try {
          handleFirestoreError(error, OperationType.LIST, 'expenses');
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      }
    );

    return () => unsubscribe();
  }, [authReady, user]);

  if (fatalError) {
    throw fatalError;
  }

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: string }).code)
          : '';
      if (
        code !== 'auth/popup-closed-by-user' &&
        code !== 'auth/cancelled-popup-request'
      ) {
        setAuthError('Unable to sign in with Google. Please try again.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  const handleAddExpense = async (payload: {
    date: string;
    category: ExpenseCategory;
    amount: number;
  }) => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'expenses'), {
        userId: user.uid,
        date: payload.date,
        category: payload.category,
        amount: payload.amount,
        createdAt: serverTimestamp(),
      });
      // Switch view to the expense's month so the newly added entry is immediately visible
      setSelectedMonth(getMonthKey(payload.date));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'expenses');
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'expenses', expenseId));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `expenses/${expenseId}`
      );
    }
  };

  const monthlyExpenses = useMemo(
    () => expenses.filter((e) => getMonthKey(e.date) === selectedMonth),
    [expenses, selectedMonth]
  );

  const monthlyTotal = useMemo(
    () => monthlyExpenses.reduce((sum, item) => sum + item.amount, 0),
    [monthlyExpenses]
  );

  const categoryTotals: CategoryTotalItem[] = useMemo(() => {
    return EXPENSE_CATEGORIES.map((category) => {
      const matching = monthlyExpenses.filter((e) => e.category === category);
      return {
        category,
        total: matching.reduce((sum, e) => sum + e.amount, 0),
        count: matching.length,
      };
    });
  }, [monthlyExpenses]);

  const monthLabel = useMemo(
    () => formatMonthLabel(selectedMonth),
    [selectedMonth]
  );

  const dailyAverage = useMemo(() => {
    if (monthlyTotal <= 0) return 0;
    const today = new Date();
    const isCurrentMonth = selectedMonth === currentMonthKey;
    const divisor = isCurrentMonth
      ? Math.max(today.getDate(), 1)
      : getDaysInMonth(selectedMonth);
    return monthlyTotal / divisor;
  }, [monthlyTotal, selectedMonth, currentMonthKey]);

  const topCategory = useMemo(() => {
    if (monthlyTotal <= 0) return null;
    return categoryTotals.reduce((best, cur) =>
      cur.total > best.total ? cur : best
    );
  }, [categoryTotals, monthlyTotal]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 1-line brand wordmark, optional nav links, 1 primary action */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
          >
            Bennett Hostel Ledger
          </a>

          {user && (
            <nav
              aria-label="Page sections"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            >
              <a
                href="#monthly-overview"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Overview
              </a>
              <a
                href="#add-expense"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Add Entry
              </a>
              <a
                href="#category-breakdown"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Categories
              </a>
              <a
                href="#expense-history"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Daily Log
              </a>
            </nav>
          )}

          <div className="flex items-center gap-3 shrink-0">
            {!authReady ? (
              <div className="w-28 h-9 bg-slate-100 rounded-lg animate-pulse" />
            ) : user ? (
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline text-xs font-medium text-slate-600 truncate max-w-[180px]">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="h-10 px-3.5 inline-flex items-center gap-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={authLoading}
                onClick={handleGoogleSignIn}
                className="h-10 px-4 inline-flex items-center gap-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                <span>{authLoading ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8">
        {!authReady ? (
          <div className="space-y-6">
            <div className="h-36 bg-white border border-slate-200 rounded-xl animate-pulse" />
            <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          </div>
        ) : !user ? (
          <div className="max-w-2xl mx-auto py-8 sm:py-14">
            <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10">
              <p className="text-xs font-medium text-blue-700">
                Bennett University Hostel Expense Tracker
              </p>
              <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Keep your monthly hostel spending in ₹ clear and organized.
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                Log daily campus expenses across Food, Hostel, Books, and
                Entertainment &amp; Others. Sign in with Google to save your
                entries to your private ledger and inspect category totals at a
                glance.
              </p>

              <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs text-slate-600">
                {EXPENSE_CATEGORIES.map((cat) => (
                  <div key={cat}>
                    <p className="font-semibold text-slate-900">{cat}</p>
                    <p className="mt-0.5 text-slate-500">Tracked in ₹</p>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={handleGoogleSignIn}
                  className="h-11 px-5 inline-flex items-center gap-2.5 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                >
                  <GoogleMark />
                  <span>
                    {authLoading
                      ? 'Connecting to Google...'
                      : 'Continue with Google'}
                  </span>
                </button>
              </div>

              {authError && (
                <p
                  role="alert"
                  className="mt-4 text-xs font-medium text-red-600"
                >
                  {authError}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {authError && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs font-medium text-red-700"
              >
                {authError}
              </div>
            )}

            {/* Prominent Monthly Total Hero Strip */}
            <section
              id="monthly-overview"
              aria-label="Monthly expense overview"
              className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-slate-500">
                      Overall Monthly Total
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs font-medium text-slate-600">
                      {monthLabel}
                    </span>
                  </div>

                  <p className="mt-2 text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 tabular-nums font-mono">
                    {formatRupees(monthlyTotal)}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 tabular-nums">
                    <span>
                      {monthlyExpenses.length}{' '}
                      {monthlyExpenses.length === 1 ? 'expense' : 'expenses'}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span>{formatRupees(dailyAverage)} / day avg</span>
                    {topCategory && topCategory.total > 0 && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span>
                          Top category: {topCategory.category} (
                          {formatRupees(topCategory.total)})
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Clean Month Switcher */}
                <div className="flex items-center gap-2 self-start sm:self-end">
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() =>
                      setSelectedMonth((prev) => shiftMonthKey(prev, -1))
                    }
                    className="w-10 h-10 inline-flex items-center justify-center bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <div className="h-10 px-4 inline-flex items-center justify-center bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 whitespace-nowrap min-w-[144px]">
                    {monthLabel}
                  </div>

                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() =>
                      setSelectedMonth((prev) => shiftMonthKey(prev, 1))
                    }
                    className="w-10 h-10 inline-flex items-center justify-center bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>

                  {selectedMonth !== currentMonthKey && (
                    <button
                      type="button"
                      onClick={() => setSelectedMonth(currentMonthKey)}
                      className="h-10 px-3 text-xs font-medium text-blue-700 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      This month
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* 3-Input Expense Entry Form */}
            <div id="add-expense">
              <ExpenseForm onAddExpense={handleAddExpense} />
            </div>

            {/* Category Summary + Bar Chart */}
            <div
              id="category-breakdown"
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
            >
              <div className="lg:col-span-5">
                <CategorySummary
                  data={categoryTotals}
                  monthlyTotal={monthlyTotal}
                />
              </div>
              <div className="lg:col-span-7">
                <CategoryBarChart
                  data={categoryTotals}
                  monthlyTotal={monthlyTotal}
                />
              </div>
            </div>

            {/* Expenses Grouped by Date */}
            <div id="expense-history">
              <ExpenseList
                expenses={monthlyExpenses}
                monthLabel={monthLabel}
                loading={expensesLoading}
                onDeleteExpense={handleDeleteExpense}
              />
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Bennett University Hostel Expense Tracker</span>
          <span>Amounts displayed in Indian Rupees (₹)</span>
        </div>
      </footer>
    </div>
  );
}
