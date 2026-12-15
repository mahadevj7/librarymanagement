import { useOutletContext } from 'react-router-dom';
import { History } from 'lucide-react';
import {
  formatCurrency,
  formatDate,
  getAccruedFine,
  getEffectiveLoanStatus,
} from '../../utils/libraryUtils';

export default function MemberHistory() {
  const { loans, loading } = useOutletContext();

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Personal Loan History</h2>
        <p className="text-xs text-slate-500">
          Complete record of your past and current library loans and fine settlements.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Book</th>
                <th className="px-4 py-3.5">Issued</th>
                <th className="px-4 py-3.5">Due Date</th>
                <th className="px-4 py-3.5">Returned</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Fine</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                    Loading history...
                  </td>
                </tr>
              ) : loans.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    <History className="mx-auto h-7 w-7 text-slate-300 mb-2" />
                    You have not borrowed any books yet.
                  </td>
                </tr>
              ) : (
                loans.map((loan) => {
                  const status = getEffectiveLoanStatus(loan);
                  const fine = getAccruedFine(loan);
                  return (
                    <tr key={loan.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{loan.bookTitle}</p>
                        <p className="font-mono-code text-[11px] text-slate-400">
                          {loan.bookIsbn}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {formatDate(loan.issueDate)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {formatDate(loan.dueDate)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {loan.returnDate ? formatDate(loan.returnDate) : '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            status === 'overdue'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : status === 'issued'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-stone-100 text-slate-700'
                          }`}
                        >
                          {status === 'overdue'
                            ? 'Overdue'
                            : status === 'issued'
                            ? 'Active'
                            : 'Returned'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs">
                        {fine > 0 ? (
                          <span
                            className={`font-mono-code font-semibold ${
                              loan.finePaid ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {formatCurrency(fine)}{' '}
                            <span className="font-sans font-normal text-slate-400">
                              {loan.status === 'returned'
                                ? loan.finePaid
                                  ? '· Paid'
                                  : '· Unpaid'
                                : '· Accruing'}
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-400">₹0</span>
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
    </div>
  );
}
