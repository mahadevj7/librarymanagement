import { useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  KeyRound,
  Mail,
  ShieldCheck,
  User,
  BookMarked,
  IndianRupee,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { formatCurrency, formatDate } from '../utils/libraryUtils';

export default function ProfilePage() {
  const { userProfile, updateProfileName, changePassword } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(userProfile?.name || '');
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const isAdmin = userProfile?.role === 'admin';

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      showToast({
        type: 'warning',
        title: 'Invalid name',
        message: 'Please enter at least 2 characters.',
      });
      return;
    }
    setSavingName(true);
    try {
      await updateProfileName(name.trim());
      showToast({
        type: 'success',
        title: 'Profile updated',
        message: 'Your display name has been updated.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Update failed',
        message: err.message || 'Unable to update profile.',
      });
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast({
        type: 'warning',
        title: 'Weak password',
        message: 'New password must be at least 6 characters.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast({
        type: 'warning',
        title: 'Passwords do not match',
        message: 'Confirm password must match your new password.',
      });
      return;
    }

    setSavingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast({
        type: 'success',
        title: 'Password updated',
        message: 'Your Firebase sign-in password has been changed.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Password update failed',
        message: err.message || 'Please verify your current password.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Profile Identity Card */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emerald-950 text-amber-100 font-serif-display text-3xl shadow-xs">
              {userProfile?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold text-slate-950">
                  {userProfile?.name}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium border ${
                    isAdmin
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      : 'bg-stone-100 text-slate-700 border-stone-200'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {isAdmin ? 'Librarian Admin' : 'Library Member'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium border ${
                    userProfile?.status === 'suspended'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  {userProfile?.status === 'suspended' ? 'Suspended' : 'Active'}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {userProfile?.email}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono-code">
                  <BadgeCheck className="h-3.5 w-3.5 text-emerald-800" />
                  {userProfile?.memberId}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Joined {formatDate(userProfile?.createdAt)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {!isAdmin && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 border-t border-stone-100 pt-5">
            <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-[#FAF9F6] px-4 py-3">
              <div className="flex items-center gap-2.5 text-xs font-medium text-slate-600">
                <BookMarked className="h-4 w-4 text-emerald-800" />
                Active Loans
              </div>
              <span className="font-mono-code text-sm font-semibold text-slate-900">
                {userProfile?.activeLoansCount || 0} / 3
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-[#FAF9F6] px-4 py-3">
              <div className="flex items-center gap-2.5 text-xs font-medium text-slate-600">
                <IndianRupee className="h-4 w-4 text-amber-700" />
                Unpaid Fines
              </div>
              <span
                className={`font-mono-code text-sm font-semibold ${
                  Number(userProfile?.totalUnpaidFines || 0) > 0
                    ? 'text-rose-600'
                    : 'text-emerald-800'
                }`}
              >
                {formatCurrency(userProfile?.totalUnpaidFines || 0)}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Edit Profile & Security */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-2xs">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
            <User className="h-4.5 w-4.5 text-emerald-900" />
            <h3 className="text-base font-semibold text-slate-900">Account Details</h3>
          </div>

          <form onSubmit={handleSaveName} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={userProfile?.email || ''}
                className="w-full rounded-xl border border-stone-200 bg-stone-100 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {isAdmin ? 'Admin ID' : 'Library Card / Member ID'}
              </label>
              <input
                type="text"
                disabled
                value={userProfile?.memberId || ''}
                className="w-full rounded-xl border border-stone-200 bg-stone-100 px-3.5 py-2.5 font-mono-code text-sm text-slate-500 cursor-not-allowed"
              />
            </div>

            <button
              type="submit"
              disabled={savingName}
              className="rounded-xl bg-emerald-950 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 transition-colors disabled:opacity-50"
            >
              {savingName ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-2xs">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
            <KeyRound className="h-4.5 w-4.5 text-emerald-900" />
            <h3 className="text-base font-semibold text-slate-900">Change Password</h3>
          </div>

          <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="rounded-xl border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-900 hover:bg-stone-50 transition-colors disabled:opacity-50"
            >
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
