import { useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  IndianRupee,
  RotateCcw,
  Sliders,
  X,
} from 'lucide-react';
import ConfirmModal from '../../components/ConfirmModal';
import { useToast } from '../../context/useToast';
import {
  issueBook,
  markFinePaid,
  returnBook,
} from '../../services/libraryService';
import {
  DEFAULT_SETTINGS,
  checkMemberEligibility,
  formatCurrency,
  formatDate,
  getAccruedFine,
  getEffectiveLoanStatus,
  getOverdueDays,
} from '../../utils/libraryUtils';

function defaultDueDateInput(days = 14) {
  const d = new Date();
  d.setDate(d.getDate() + Number(days || 14));
  return d.toISOString().slice(0, 10);
}

export default function AdminCirculation() {
  const { books, users, loans, settings = DEFAULT_SETTINGS, refreshData } = useOutletContext();
  const { showToast } = useToast();

  const members = useMemo(
    () => users.filter((u) => u.role !== 'admin'),
    [users]
  );
  const availableBooks = useMemo(
    () => books.filter((b) => Number(b.availableCopies || 0) > 0),
    [books]
  );

  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedBookId, setSelectedBookId] = useState('');
  const [dueDateStr, setDueDateStr] = useState(() =>
    defaultDueDateInput(settings.defaultLoanDays)
  );
  const [issuing, setIssuing] = useState(false);

  const [filterTab, setFilterTab] = useState('all');
  const [returnTarget, setReturnTarget] = useState(null);
  const [returnFineInput, setReturnFineInput] = useState('');
  const [fineTarget, setFineTarget] = useState(null);
  const [processing, setProcessing] = useState(false);

  const selectedMember = useMemo(
    () => members.find((m) => m.uid === selectedUserId) || null,
    [members, selectedUserId]
  );
  const eligibility = useMemo(
    () => (selectedMember ? checkMemberEligibility(selectedMember, settings) : null),
    [selectedMember, settings]
  );

  const filteredLoans = useMemo(() => {
    return loans.filter((loan) => {
      const effective = getEffectiveLoanStatus(loan);
      if (filterTab === 'issued') return effective === 'issued';
      if (filterTab === 'overdue') return effective === 'overdue';
      if (filterTab === 'returned') return effective === 'returned';
      if (filterTab === 'unpaid')
        return loan.status === 'returned' && !loan.finePaid && Number(loan.fineAmount || 0) > 0;
      return true;
    });
  }, [loans, filterTab]);

  const openReturnModal = (loan) => {
    const suggested = getAccruedFine(loan, new Date(), settings.finePerDay);
    setReturnTarget(loan);
    setReturnFineInput(String(suggested));
  };

  const handleIssue = async (e) => {
    e.preventDefault();
    if (!selectedUserId || !selectedBookId) {
      showToast({
        type: 'warning',
        title: 'Incomplete selection',
        message: 'Select both a member and an available book.',
      });
      return;
    }

    setIssuing(true);
    try {
      const dueDate = new Date(`${dueDateStr}T23:59:59`);
      await issueBook({
        bookId: selectedBookId,
        userId: selectedUserId,
        dueDate,
      });
      await refreshData();
      showToast({
        type: 'success',
        title: 'Book issued successfully',
        message: 'Firestore transaction committed and inventory counters updated.',
      });
      setSelectedBookId('');
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Issue blocked',
        message: err.message || 'Could not issue book.',
      });
    } finally {
      setIssuing(false);
    }
  };

  const handleConfirmReturn = async (e) => {
    e.preventDefault();
    if (!returnTarget) return;
    setProcessing(true);
    try {
      const customFine =
        returnFineInput !== '' && Number(returnFineInput) >= 0
          ? Number(returnFineInput)
          : undefined;
      const res = await returnBook({
        loanId: returnTarget.id,
        customFineAmount: customFine,
      });
      await refreshData();
      showToast({
        type: 'success',
        title: 'Book returned',
        message:
          res.fineAmount > 0
            ? `Returned (${res.overdueDays} day(s) overdue). Assessed fine: ${formatCurrency(res.fineAmount)}.`
            : 'Returned cleanly with zero fine.',
      });
      setReturnTarget(null);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Return failed',
        message: err.message,
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmFinePaid = async () => {
    if (!fineTarget) return;
    setProcessing(true);
    try {
      await markFinePaid({ loanId: fineTarget.id });
      await refreshData();
      showToast({
        type: 'success',
        title: 'Fine marked paid',
        message: `Settled ${formatCurrency(fineTarget.fineAmount)} for ${fineTarget.userName}.`,
      });
      setFineTarget(null);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Payment update failed',
        message: err.message,
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Issue Book Panel */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-950 text-amber-100">
              <ArrowLeftRight className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Issue Book Transaction</h2>
              <p className="text-xs text-slate-500">
                Blocks suspended members, fines above {formatCurrency(settings.maxUnpaidFinesLimit)}, or members with {settings.maxActiveLoans} active loans.
              </p>
            </div>
          </div>

          <Link
            to="/admin/settings"
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-100 transition-colors"
          >
            <Sliders className="h-3.5 w-3.5 text-emerald-800" />
            Fine Rate: {formatCurrency(settings.finePerDay)}/day
          </Link>
        </div>

        <form onSubmit={handleIssue} className="mt-5 grid gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Select Member
            </label>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
            >
              <option value="">Choose a member...</option>
              {members.map((m) => (
                <option key={m.uid} value={m.uid}>
                  {m.name} ({m.memberId}) — {m.activeLoansCount || 0}/{settings.maxActiveLoans} loans
                  {m.status === 'suspended' ? ' [SUSPENDED]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Select Available Book
            </label>
            <select
              value={selectedBookId}
              onChange={(e) => setSelectedBookId(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
            >
              <option value="">Choose an available book...</option>
              {availableBooks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} ({b.availableCopies} left)
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Due Date
            </label>
            <input
              type="date"
              required
              value={dueDateStr}
              onChange={(e) => setDueDateStr(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={issuing || (eligibility && !eligibility.eligible)}
              className="w-full rounded-xl bg-emerald-950 px-4 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-emerald-900 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {issuing ? 'Issuing...' : 'Issue Book'}
            </button>
          </div>
        </form>

        {selectedMember && eligibility && (
          <div
            className={`mt-4 rounded-xl border p-3.5 text-xs flex items-start gap-2.5 ${
              eligibility.eligible
                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                : 'border-rose-200 bg-rose-50/80 text-rose-800'
            }`}
          >
            {eligibility.eligible ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
            )}
            <div>
              <p className="font-semibold">
                {selectedMember.name} · Active Loans: {selectedMember.activeLoansCount || 0}/
                {settings.maxActiveLoans} · Unpaid Fines:{' '}
                {formatCurrency(selectedMember.totalUnpaidFines || 0)}
              </p>
              {!eligibility.eligible && (
                <ul className="mt-1 list-disc list-inside space-y-0.5">
                  {eligibility.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Circulation Ledger */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">Circulation Ledger</h2>
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-stone-200 bg-white p-1">
            {[
              { id: 'all', label: 'All Loans' },
              { id: 'issued', label: 'Issued' },
              { id: 'overdue', label: 'Overdue' },
              { id: 'returned', label: 'Returned' },
              { id: 'unpaid', label: 'Unpaid Fines' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  filterTab === tab.id
                    ? 'bg-emerald-950 text-white'
                    : 'text-slate-600 hover:bg-stone-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Book</th>
                  <th className="px-4 py-3.5">Member</th>
                  <th className="px-4 py-3.5">Issued</th>
                  <th className="px-4 py-3.5">Due Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Fine</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {filteredLoans.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-slate-500">
                      No loans in this view.
                    </td>
                  </tr>
                ) : (
                  filteredLoans.map((loan) => {
                    const effectiveStatus = getEffectiveLoanStatus(loan);
                    const fine = getAccruedFine(loan, new Date(), settings.finePerDay);
                    const overdueDays =
                      loan.status !== 'returned' ? getOverdueDays(loan.dueDate) : 0;

                    return (
                      <tr key={loan.id} className="hover:bg-stone-50/70 transition-colors">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-slate-900">{loan.bookTitle}</p>
                          <p className="font-mono-code text-[11px] text-slate-400">
                            {loan.bookIsbn}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-slate-800">{loan.userName}</p>
                          <p className="font-mono-code text-[11px] text-slate-400">
                            {loan.userMemberId}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {formatDate(loan.issueDate)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {formatDate(loan.dueDate)}
                        </td>
                        <td className="px-4 py-3.5">
                          {effectiveStatus === 'returned' ? (
                            <span className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                              Returned {formatDate(loan.returnDate)}
                            </span>
                          ) : effectiveStatus === 'overdue' ? (
                            <span className="inline-flex items-center rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                              Overdue ({overdueDays}d)
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                              Issued
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          {fine > 0 ? (
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`font-mono-code text-xs font-semibold ${
                                  loan.finePaid ? 'text-emerald-700' : 'text-rose-600'
                                }`}
                              >
                                {formatCurrency(fine)}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {loan.status === 'returned'
                                  ? loan.finePaid
                                    ? '(Paid)'
                                    : '(Unpaid)'
                                  : '(Accruing)'}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">₹0</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {loan.status !== 'returned' ? (
                            <button
                              type="button"
                              onClick={() => openReturnModal(loan)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-stone-50 transition-colors"
                            >
                              <RotateCcw className="h-3.5 w-3.5 text-emerald-800" />
                              Return Book
                            </button>
                          ) : !loan.finePaid && loan.fineAmount > 0 ? (
                            <button
                              type="button"
                              onClick={() => setFineTarget(loan)}
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors"
                            >
                              <IndianRupee className="h-3.5 w-3.5" />
                              Mark Fine Paid
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">Settled</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Return & Fine Assessment Modal */}
      {returnTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl animate-fade-up">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                Complete Book Return
              </h3>
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmReturn} className="mt-4 space-y-4">
              <div className="rounded-xl bg-[#FAF9F6] border border-stone-200 p-3.5 text-xs space-y-1">
                <p className="font-semibold text-slate-900 text-sm">
                  {returnTarget.bookTitle}
                </p>
                <p className="text-slate-600">
                  Member: {returnTarget.userName} ({returnTarget.userMemberId})
                </p>
                <p className="text-slate-600">
                  Due Date: {formatDate(returnTarget.dueDate)} ·{' '}
                  {getOverdueDays(returnTarget.dueDate) > 0 ? (
                    <span className="font-semibold text-rose-600">
                      {getOverdueDays(returnTarget.dueDate)} day(s) overdue
                    </span>
                  ) : (
                    <span className="font-semibold text-emerald-700">On time</span>
                  )}
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Fine Amount to Assess (₹)
                </label>
                <div className="relative">
                  <IndianRupee className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={returnFineInput}
                    onChange={(e) => setReturnFineInput(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] py-2.5 pl-9 pr-3 text-sm font-medium text-slate-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Auto-calculated at {formatCurrency(settings.finePerDay)}/day. You may adjust or waive (set to 0) before confirming.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setReturnTarget(null)}
                  disabled={processing}
                  className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="rounded-xl bg-emerald-950 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-900 disabled:opacity-50"
                >
                  {processing ? 'Processing...' : 'Confirm Return'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(fineTarget)}
        title="Mark Fine as Paid"
        variant="primary"
        confirmLabel="Confirm Payment"
        loading={processing}
        description={
          fineTarget
            ? `Mark the ${formatCurrency(fineTarget.fineAmount)} fine for "${fineTarget.bookTitle}" (${fineTarget.userName}) as paid? This will reduce their unpaid fine balance.`
            : ''
        }
        onConfirm={handleConfirmFinePaid}
        onCancel={() => setFineTarget(null)}
      />
    </div>
  );
}
