import { useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookCopy,
  BookOpenCheck,
  Database,
  Download,
  IndianRupee,
  Layers,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { useToast } from '../../context/useToast';
import ConfirmModal from '../../components/ConfirmModal';
import {
  downloadReportCsv,
  loadSampleLibraryData,
  returnBook,
} from '../../services/libraryService';
import {
  formatCurrency,
  formatDate,
  getAccruedFine,
  getOverdueDays,
} from '../../utils/libraryUtils';

export default function AdminDashboard() {
  const { books, loans, settings, dataLoading, refreshData } = useOutletContext();
  const finePerDay = settings?.finePerDay ?? 10;
  const { showToast } = useToast();

  const [seeding, setSeeding] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [returnTarget, setReturnTarget] = useState(null);
  const [returning, setReturning] = useState(false);

  const metrics = useMemo(() => {
    const totalTitles = books.length;
    const totalCopies = books.reduce((s, b) => s + Number(b.totalCopies || 0), 0);
    const availableCopies = books.reduce((s, b) => s + Number(b.availableCopies || 0), 0);
    const activeLoans = loans.filter((l) => l.status !== 'returned');
    const overdueLoans = activeLoans.filter((l) => getOverdueDays(l.dueDate) > 0);

    const unpaidFines = loans
      .filter((l) => !l.finePaid && Number(l.fineAmount || 0) > 0)
      .reduce((s, l) => s + Number(l.fineAmount || 0), 0);

    const accruedActiveFines = overdueLoans.reduce(
      (s, l) => s + getAccruedFine(l, new Date(), finePerDay),
      0
    );

    const collectedFines = loans
      .filter((l) => l.finePaid && Number(l.fineAmount || 0) > 0)
      .reduce((s, l) => s + Number(l.fineAmount || 0), 0);

    return {
      totalTitles,
      totalCopies,
      availableCopies,
      activeLoansCount: activeLoans.length,
      overdueLoans,
      unpaidFines: unpaidFines + accruedActiveFines,
      collectedFines,
    };
  }, [books, loans, finePerDay]);

  const topBorrowed = useMemo(() => {
    return [...books]
      .sort((a, b) => Number(b.borrowCount || 0) - Number(a.borrowCount || 0))
      .slice(0, 6);
  }, [books]);

  const maxBorrowCount = Math.max(
    1,
    ...topBorrowed.map((b) => Number(b.borrowCount || 0))
  );

  const handleSeedData = async () => {
    setSeeding(true);
    try {
      const { booksAdded, loansAdded } = await loadSampleLibraryData();
      await refreshData();
      if (booksAdded === 0 && loansAdded === 0) {
        showToast({
          type: 'info',
          title: 'Sample data already in Firestore',
          message: 'All 10 sample titles and circulation records are present.',
        });
      } else {
        showToast({
          type: 'success',
          title: 'Sample library data loaded',
          message: `Added ${booksAdded} books and ${loansAdded} sample circulation records to Firestore.`,
        });
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Seed failed',
        message: err.message || 'Could not populate sample data.',
      });
    } finally {
      setSeeding(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await downloadReportCsv();
      showToast({
        type: 'success',
        title: 'CSV report exported',
        message: 'Downloaded report directly from backend API.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Export failed',
        message: err.message || 'Could not export CSV report.',
      });
    } finally {
      setExporting(false);
    }
  };

  const confirmReturn = async () => {
    if (!returnTarget) return;
    setReturning(true);
    try {
      const res = await returnBook({ loanId: returnTarget.id });
      await refreshData();
      showToast({
        type: 'success',
        title: 'Book returned',
        message:
          res.fineAmount > 0
            ? `Returned (${res.overdueDays} days overdue). Fine assessed: ${formatCurrency(res.fineAmount)}.`
            : 'Returned on time with no fine.',
      });
      setReturnTarget(null);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Return failed',
        message: err.message,
      });
    } finally {
      setReturning(false);
    }
  };

  if (dataLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl border border-stone-200 bg-white animate-pulse" />
        ))}
      </div>
    );
  }

  const kpiCards = [
    {
      label: 'Total Books',
      value: metrics.totalTitles,
      sub: `${metrics.totalCopies} total copies`,
      icon: Layers,
      accent: 'text-emerald-900 bg-emerald-50 border-emerald-200/70',
    },
    {
      label: 'Available Copies',
      value: metrics.availableCopies,
      sub: `${metrics.totalCopies - metrics.availableCopies} checked out`,
      icon: BookCopy,
      accent: 'text-sky-900 bg-sky-50 border-sky-200/70',
    },
    {
      label: 'Active Loans',
      value: metrics.activeLoansCount,
      sub: 'Currently in circulation',
      icon: BookOpenCheck,
      accent: 'text-indigo-900 bg-indigo-50 border-indigo-200/70',
    },
    {
      label: 'Overdue Books',
      value: metrics.overdueLoans.length,
      sub: 'Past due date',
      icon: AlertTriangle,
      accent:
        metrics.overdueLoans.length > 0
          ? 'text-rose-700 bg-rose-50 border-rose-200/80'
          : 'text-slate-700 bg-stone-100 border-stone-200',
    },
    {
      label: 'Unpaid / Collected Fines',
      value: formatCurrency(metrics.unpaidFines),
      sub: `${formatCurrency(metrics.collectedFines)} collected`,
      icon: IndianRupee,
      accent: 'text-amber-900 bg-amber-50 border-amber-200/80',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4">
        <div>
          <p className="text-sm font-semibold text-slate-900">Library Operations &amp; Reports</p>
          <p className="text-xs text-slate-500">
            Seed Firestore sample records, refresh live metrics, or export a CSV snapshot.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={refreshData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-stone-50 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleSeedData}
            disabled={seeding}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-[#FAF9F6] px-4 py-2 text-xs sm:text-sm font-medium text-slate-800 hover:bg-stone-100 transition-colors disabled:opacity-50"
          >
            <Database className="h-4 w-4 text-emerald-800" />
            {seeding ? 'Seeding Firestore...' : 'Load Sample Library Data'}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-950 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-emerald-900 transition-colors disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-amber-200" />
            {exporting ? 'Exporting...' : 'Export CSV Report'}
          </button>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{card.label}</span>
                <span className={`rounded-lg border p-1.5 ${card.accent}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Analytics Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4.5 w-4.5 text-emerald-800" />
              <h2 className="text-base font-semibold text-slate-900">Most Borrowed Books</h2>
            </div>
            <Link
              to="/admin/books"
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-900 hover:underline"
            >
              Catalog <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {topBorrowed.length === 0 ? (
            <p className="mt-8 text-center text-sm text-slate-500">
              No books in Firestore yet. Click &ldquo;Load Sample Library Data&rdquo; above or add a book.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {topBorrowed.map((book, idx) => {
                const count = Number(book.borrowCount || 0);
                const pct = Math.max(6, Math.round((count / maxBorrowCount) * 100));
                return (
                  <div key={book.id}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate font-medium text-slate-800">
                        <span className="font-mono-code text-xs text-slate-400 mr-2">
                          0{idx + 1}
                        </span>
                        {book.title}
                      </span>
                      <span className="shrink-0 font-mono-code text-xs font-semibold text-emerald-900">
                        {count} loans
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-stone-100">
                      <div
                        className="h-full rounded-full bg-emerald-800 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4.5 w-4.5 text-rose-600" />
              <h2 className="text-base font-semibold text-slate-900">Overdue Loans</h2>
            </div>
            <Link
              to="/admin/circulation"
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-900 hover:underline"
            >
              Circulation Desk <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {metrics.overdueLoans.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-stone-200 bg-[#FAF9F6] p-8 text-center">
              <p className="text-sm font-medium text-slate-800">No overdue books</p>
              <p className="mt-1 text-xs text-slate-500">
                All active loans are currently within their return window.
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-stone-100">
              {metrics.overdueLoans.map((loan) => {
                const daysOver = getOverdueDays(loan.dueDate);
                const fine = getAccruedFine(loan, new Date(), finePerDay);
                return (
                  <div
                    key={loan.id}
                    className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {loan.bookTitle}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {loan.userName} ({loan.userMemberId}) · Due {formatDate(loan.dueDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="rounded-full bg-rose-50 border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700">
                        {daysOver}d late · {formatCurrency(fine)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setReturnTarget(loan)}
                        className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-stone-50 transition-colors"
                      >
                        Return
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(returnTarget)}
        title="Return Overdue Book"
        variant="warning"
        loading={returning}
        confirmLabel="Confirm Return"
        description={
          returnTarget
            ? `Mark "${returnTarget.bookTitle}" returned from ${returnTarget.userName}? This is ${getOverdueDays(
                returnTarget.dueDate
              )} day(s) overdue and will record an unpaid fine of ${formatCurrency(
                getAccruedFine(returnTarget, new Date(), finePerDay)
              )}.`
            : ''
        }
        onConfirm={confirmReturn}
        onCancel={() => setReturnTarget(null)}
      />
    </div>
  );
}
