import { useMemo } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookMarked,
  Clock,
  IndianRupee,
  Library,
  ShieldAlert,
} from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  formatCurrency,
  formatDate,
  getAccruedFine,
  getDaysRemaining,
  getOverdueDays,
} from '../../utils/libraryUtils';

export default function MemberOverview() {
  const { loans, settings = DEFAULT_SETTINGS, loading, userProfile } = useOutletContext();

  const activeLoans = useMemo(
    () => loans.filter((l) => l.status !== 'returned'),
    [loans]
  );

  const overdueLoans = useMemo(
    () => activeLoans.filter((l) => getOverdueDays(l.dueDate) > 0),
    [activeLoans]
  );

  const unpaidReturnedFines = useMemo(
    () =>
      loans
        .filter((l) => l.status === 'returned' && !l.finePaid && l.fineAmount > 0)
        .reduce((s, l) => s + Number(l.fineAmount || 0), 0),
    [loans]
  );

  const accruingFines = useMemo(
    () => overdueLoans.reduce((s, l) => s + getAccruedFine(l, new Date(), settings.finePerDay), 0),
    [overdueLoans, settings.finePerDay]
  );

  const totalUnpaidDisplay = Math.max(
    Number(userProfile?.totalUnpaidFines || 0),
    unpaidReturnedFines
  );

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl border border-stone-200 bg-white animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Status Alert Banners */}
      {userProfile?.status === 'suspended' && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3 text-rose-900">
          <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold">Account Suspended</p>
            <p className="text-xs text-rose-800 mt-0.5">
              Your borrowing privileges are currently paused. Please settle any unpaid fines or contact a librarian to reactivate your account.
            </p>
          </div>
        </div>
      )}

      {(totalUnpaidDisplay > 0 || accruingFines > 0) && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 flex items-start justify-between gap-4 text-amber-950">
          <div className="flex items-start gap-3">
            <IndianRupee className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">
                Outstanding Fines: {formatCurrency(totalUnpaidDisplay + accruingFines)}
              </p>
              <p className="text-xs text-amber-900/90 mt-0.5">
                {totalUnpaidDisplay > settings.maxUnpaidFinesLimit
                  ? `Unpaid fines exceed ${formatCurrency(settings.maxUnpaidFinesLimit)}. New book checkouts are blocked until settled at the circulation desk.`
                  : 'Please settle unpaid balances at the circulation desk when returning books.'}
              </p>
            </div>
          </div>
          <Link
            to="/member/history"
            className="shrink-0 text-xs font-semibold text-amber-900 hover:underline"
          >
            View Ledger →
          </Link>
        </div>
      )}

      {/* KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active Loans</span>
            <BookMarked className="h-4 w-4 text-emerald-800" />
          </div>
          <p className="mt-3 text-2xl font-semibold text-slate-950">
            {activeLoans.length}{' '}
            <span className="text-sm font-normal text-slate-400">/ {settings.maxActiveLoans}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Borrowing limit</p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Overdue Items</span>
            <AlertTriangle
              className={`h-4 w-4 ${
                overdueLoans.length > 0 ? 'text-rose-600' : 'text-slate-400'
              }`}
            />
          </div>
          <p className="mt-3 text-2xl font-semibold text-slate-950">
            {overdueLoans.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {formatCurrency(settings.finePerDay)}/day after due date
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Unpaid Fines</span>
            <IndianRupee className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-3 text-2xl font-semibold text-slate-950">
            {formatCurrency(totalUnpaidDisplay)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {accruingFines > 0 ? `+ ${formatCurrency(accruingFines)} accruing` : 'Assessed balance'}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Borrowed</span>
            <Clock className="h-4 w-4 text-slate-500" />
          </div>
          <p className="mt-3 text-2xl font-semibold text-slate-950">{loans.length}</p>
          <p className="mt-1 text-xs text-slate-500">All-time library loans</p>
        </div>
      </div>

      {/* Active Loans with Countdown / Overdue Badges */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Currently Checked Out
            </h2>
            <p className="text-xs text-slate-500">
              Keep track of upcoming return deadlines and accrued late fees.
            </p>
          </div>
          <Link
            to="/member/catalog"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-950 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-900 transition-colors"
          >
            <Library className="h-3.5 w-3.5" />
            Browse Catalog
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {activeLoans.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-stone-200 bg-[#FAF9F6] p-10 text-center">
            <BookMarked className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-3 text-sm font-medium text-slate-800">
              No active loans right now
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Browse the catalog to find your next read and visit the desk to borrow.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {activeLoans.map((loan) => {
              const daysOver = getOverdueDays(loan.dueDate);
              const daysLeft = getDaysRemaining(loan.dueDate);
              const fine = getAccruedFine(loan, new Date(), settings.finePerDay);

              let badgeLabel = `Due in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`;
              let badgeClass =
                'bg-emerald-50 text-emerald-800 border border-emerald-200';

              if (daysOver > 0) {
                badgeLabel = `${daysOver}d overdue · ${formatCurrency(fine)} fine`;
                badgeClass = 'bg-rose-50 text-rose-700 border border-rose-200';
              } else if (daysLeft === 0) {
                badgeLabel = 'Due today';
                badgeClass = 'bg-amber-50 text-amber-800 border border-amber-200';
              } else if (daysLeft <= 2) {
                badgeLabel = `Due in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`;
                badgeClass = 'bg-amber-50 text-amber-800 border border-amber-200';
              }

              return (
                <div
                  key={loan.id}
                  className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {loan.bookTitle}
                      </h3>
                      <p className="font-mono-code text-[11px] text-slate-500 mt-0.5">
                        ISBN {loan.bookIsbn}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${badgeClass}`}
                    >
                      {badgeLabel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-stone-200/70 pt-3 text-xs text-slate-600">
                    <span>Issued: {formatDate(loan.issueDate)}</span>
                    <span className="font-medium text-slate-800">
                      Due: {formatDate(loan.dueDate)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
