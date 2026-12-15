import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CalendarClock, IndianRupee, Save, ShieldCheck, Sliders } from 'lucide-react';
import { useToast } from '../../context/useToast';
import { updateLibrarySettings } from '../../services/libraryService';
import { DEFAULT_SETTINGS, formatCurrency } from '../../utils/libraryUtils';

export default function AdminSettings() {
  const { settings = DEFAULT_SETTINGS, refreshData } = useOutletContext();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    finePerDay: settings.finePerDay,
    maxActiveLoans: settings.maxActiveLoans,
    maxUnpaidFinesLimit: settings.maxUnpaidFinesLimit,
    defaultLoanDays: settings.defaultLoanDays,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateLibrarySettings({
        finePerDay: Number(form.finePerDay),
        maxActiveLoans: Number(form.maxActiveLoans),
        maxUnpaidFinesLimit: Number(form.maxUnpaidFinesLimit),
        defaultLoanDays: Number(form.defaultLoanDays),
      });
      await refreshData();
      showToast({
        type: 'success',
        title: 'Library policies updated',
        message: `Fine rate set to ${formatCurrency(form.finePerDay)}/day.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Failed to save settings',
        message: err.message || 'Unable to update library settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          Fine Rates &amp; Circulation Policies
        </h2>
        <p className="text-xs text-slate-500">
          Configure daily overdue fine rates, default due-date windows, and member borrowing caps across the entire system.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="md:col-span-7 rounded-2xl border border-stone-200 bg-white p-6 shadow-2xs space-y-5"
        >
          <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
            <Sliders className="h-4.5 w-4.5 text-emerald-900" />
            <h3 className="text-base font-semibold text-slate-900">Policy Controls</h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Overdue Fine Per Day (₹)
              </label>
              <div className="relative">
                <IndianRupee className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={form.finePerDay}
                  onChange={(e) => setForm({ ...form, finePerDay: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] py-2.5 pl-9 pr-3 text-sm font-medium text-slate-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Applied automatically per day past due date.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Unpaid Fine Block Threshold (₹)
              </label>
              <div className="relative">
                <IndianRupee className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="number"
                  min={0}
                  step={5}
                  required
                  value={form.maxUnpaidFinesLimit}
                  onChange={(e) =>
                    setForm({ ...form, maxUnpaidFinesLimit: e.target.value })
                  }
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] py-2.5 pl-9 pr-3 text-sm font-medium text-slate-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Blocks new issues when unpaid fines exceed this amount.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Max Active Loans per Member
              </label>
              <input
                type="number"
                min={1}
                max={20}
                required
                value={form.maxActiveLoans}
                onChange={(e) => setForm({ ...form, maxActiveLoans: e.target.value })}
                className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Maximum concurrent books checked out.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Default Loan Duration (Days)
              </label>
              <div className="relative">
                <CalendarClock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="number"
                  min={1}
                  max={180}
                  required
                  value={form.defaultLoanDays}
                  onChange={(e) => setForm({ ...form, defaultLoanDays: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] py-2.5 pl-9 pr-3 text-sm font-medium text-slate-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Pre-fills the due date on the Circulation Desk.
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-stone-100 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-950 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 transition-colors disabled:opacity-50"
            >
              <Save className="h-4 w-4 text-amber-200" />
              {saving ? 'Saving Policy...' : 'Save Fine & Loan Policy'}
            </button>
          </div>
        </form>

        <aside className="md:col-span-5 rounded-2xl border border-stone-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
            <ShieldCheck className="h-4.5 w-4.5 text-emerald-900" />
            <h3 className="text-base font-semibold text-slate-900">Active Rules Summary</h3>
          </div>

          <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
            <div className="rounded-xl bg-[#FAF9F6] border border-stone-200/80 p-3.5">
              <p className="font-semibold text-slate-900">Automatic Overdue Assessment</p>
              <p className="mt-1">
                Books returned late accrue{' '}
                <strong className="text-emerald-900">
                  {formatCurrency(form.finePerDay || 0)}/day
                </strong>
                . Librarians can also override or waive fines individually at return time.
              </p>
            </div>

            <div className="rounded-xl bg-[#FAF9F6] border border-stone-200/80 p-3.5">
              <p className="font-semibold text-slate-900">Checkout Guardrails</p>
              <p className="mt-1">
                Members are blocked from borrowing if suspended, holding{' '}
                <strong>{form.maxActiveLoans || 1}</strong> active loans, or owing more than{' '}
                <strong>{formatCurrency(form.maxUnpaidFinesLimit || 0)}</strong>.
              </p>
            </div>

            <div className="rounded-xl bg-[#FAF9F6] border border-stone-200/80 p-3.5">
              <p className="font-semibold text-slate-900">Default Due Window</p>
              <p className="mt-1">
                New loans default to <strong>{form.defaultLoanDays || 14} days</strong> from issue date (adjustable per checkout).
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
