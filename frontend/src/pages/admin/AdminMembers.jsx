import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { History, IndianRupee, Search, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import ConfirmModal from '../../components/ConfirmModal';
import { useToast } from '../../context/useToast';
import { markFinePaid, toggleMemberStatus } from '../../services/libraryService';
import {
  formatCurrency,
  formatDate,
  getAccruedFine,
  getEffectiveLoanStatus,
} from '../../utils/libraryUtils';

export default function AdminMembers() {
  const { users, loans, refreshData } = useOutletContext();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusTarget, setStatusTarget] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [selectedMember, setSelectedMember] = useState(null);
  const [payingLoanId, setPayingLoanId] = useState(null);

  const members = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .filter((u) => u.role !== 'admin')
      .filter(
        (u) =>
          !q ||
          (u.name || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.memberId || '').toLowerCase().includes(q)
      );
  }, [users, search]);

  const memberLoans = useMemo(() => {
    if (!selectedMember) return [];
    return loans.filter((l) => l.userId === selectedMember.uid);
  }, [loans, selectedMember]);

  const liveSelectedMember = useMemo(() => {
    if (!selectedMember) return null;
    return users.find((u) => u.uid === selectedMember.uid) || selectedMember;
  }, [users, selectedMember]);

  const handleToggleStatus = async () => {
    if (!statusTarget) return;
    setUpdatingStatus(true);
    const nextStatus = statusTarget.status === 'active' ? 'suspended' : 'active';
    try {
      await toggleMemberStatus(statusTarget.uid, nextStatus);
      await refreshData();
      showToast({
        type: 'success',
        title: `Member ${nextStatus}`,
        message: `${statusTarget.name} is now ${nextStatus}.`,
      });
      setStatusTarget(null);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Status update failed',
        message: err.message,
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handlePayFine = async (loan) => {
    setPayingLoanId(loan.id);
    try {
      await markFinePaid({ loanId: loan.id });
      await refreshData();
      showToast({
        type: 'success',
        title: 'Fine settled',
        message: `Marked ${formatCurrency(loan.fineAmount)} as paid.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Failed to settle fine',
        message: err.message,
      });
    } finally {
      setPayingLoanId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Registered Members</h2>
          <p className="text-xs text-slate-500">
            Manage borrowing privileges, review member histories, and settle unpaid fines.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, member ID..."
            className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-emerald-800 focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Member</th>
                <th className="px-4 py-3.5">Member ID</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Active Loans</th>
                <th className="px-4 py-3.5">Unpaid Fines</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {members.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                    No members found.
                  </td>
                </tr>
              ) : (
                members.map((member) => {
                  const isSuspended = member.status === 'suspended';
                  return (
                    <tr key={member.uid} className="hover:bg-stone-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{member.name}</p>
                        <p className="text-xs text-slate-500">{member.email}</p>
                      </td>
                      <td className="px-4 py-3.5 font-mono-code text-xs text-slate-600">
                        {member.memberId}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            isSuspended
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          }`}
                        >
                          {isSuspended ? 'Suspended' : 'Active'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono-code text-xs text-slate-700">
                        {member.activeLoansCount || 0} / 3
                      </td>
                      <td className="px-4 py-3.5 font-mono-code text-xs">
                        <span
                          className={
                            Number(member.totalUnpaidFines || 0) > 0
                              ? 'font-semibold text-rose-600'
                              : 'text-slate-500'
                          }
                        >
                          {formatCurrency(member.totalUnpaidFines || 0)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedMember(member)}
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-50 transition-colors"
                          >
                            <History className="h-3.5 w-3.5" />
                            History
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatusTarget(member)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                              isSuspended
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                                : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            }`}
                          >
                            {isSuspended ? (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Activate
                              </>
                            ) : (
                              <>
                                <ShieldAlert className="h-3.5 w-3.5" />
                                Suspend
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Member Borrowing History Drawer */}
      {liveSelectedMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/40 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-stone-200 pb-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {liveSelectedMember.name}
                </h3>
                <p className="font-mono-code text-xs text-slate-500 mt-0.5">
                  {liveSelectedMember.memberId} · {liveSelectedMember.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-3.5">
                <p className="text-xs text-slate-500">Active Loans</p>
                <p className="mt-1 text-lg font-semibold text-slate-900">
                  {liveSelectedMember.activeLoansCount || 0} / 3
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-3.5">
                <p className="text-xs text-slate-500">Unpaid Fines</p>
                <p
                  className={`mt-1 text-lg font-semibold ${
                    Number(liveSelectedMember.totalUnpaidFines || 0) > 0
                      ? 'text-rose-600'
                      : 'text-emerald-800'
                  }`}
                >
                  {formatCurrency(liveSelectedMember.totalUnpaidFines || 0)}
                </p>
              </div>
            </div>

            <h4 className="mt-6 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Borrowing History ({memberLoans.length})
            </h4>

            <div className="mt-3 space-y-3">
              {memberLoans.length === 0 ? (
                <p className="rounded-xl border border-dashed border-stone-200 p-6 text-center text-xs text-slate-500">
                  No borrowing activity recorded yet.
                </p>
              ) : (
                memberLoans.map((loan) => {
                  const status = getEffectiveLoanStatus(loan);
                  const fine = getAccruedFine(loan);
                  return (
                    <div
                      key={loan.id}
                      className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {loan.bookTitle}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Issued {formatDate(loan.issueDate)} · Due {formatDate(loan.dueDate)}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            status === 'overdue'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : status === 'issued'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-stone-200/70 text-slate-700'
                          }`}
                        >
                          {status}
                        </span>
                      </div>

                      {fine > 0 && (
                        <div className="mt-3 flex items-center justify-between border-t border-stone-200/70 pt-2.5 text-xs">
                          <span className="font-medium text-slate-700">
                            Fine: {formatCurrency(fine)}{' '}
                            {loan.status === 'returned'
                              ? loan.finePaid
                                ? '(Paid)'
                                : '(Unpaid)'
                              : '(Accruing)'}
                          </span>
                          {loan.status === 'returned' && !loan.finePaid && (
                            <button
                              type="button"
                              disabled={payingLoanId === loan.id}
                              onClick={() => handlePayFine(loan)}
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-200"
                            >
                              <IndianRupee className="h-3 w-3" />
                              {payingLoanId === loan.id ? 'Updating...' : 'Mark Paid'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(statusTarget)}
        title={
          statusTarget?.status === 'active'
            ? 'Suspend Member Account'
            : 'Reactivate Member Account'
        }
        variant={statusTarget?.status === 'active' ? 'danger' : 'primary'}
        confirmLabel={
          statusTarget?.status === 'active' ? 'Suspend Member' : 'Activate Member'
        }
        loading={updatingStatus}
        description={
          statusTarget
            ? statusTarget.status === 'active'
              ? `Suspending ${statusTarget.name} will prevent them from borrowing new books until reactivated.`
              : `Reactivate ${statusTarget.name}'s borrowing privileges?`
            : ''
        }
        onConfirm={handleToggleStatus}
        onCancel={() => setStatusTarget(null)}
      />
    </div>
  );
}
