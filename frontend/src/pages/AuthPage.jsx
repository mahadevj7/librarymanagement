import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Info,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

export default function AuthPage({ initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showAdminGuide, setShowAdminGuide] = useState(false);

  const { userProfile, authError, isFirebaseConfigured, login, register } = useAuth();
  const { showToast } = useToast();

  if (userProfile) {
    return <Navigate to={userProfile.role === 'admin' ? '/admin' : '/member'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const profile = await login(email, password);
        showToast({
          type: 'success',
          title: 'Welcome back',
          message: `Signed in as ${profile?.name || email}.`,
        });
      } else {
        if (!name.trim()) throw new Error('Please enter your full name.');
        await register({ name, email, password });
        showToast({
          type: 'success',
          title: 'Membership created',
          message: 'Your member profile has been saved in Firestore.',
        });
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: mode === 'login' ? 'Sign in failed' : 'Registration failed',
        message: err.message || 'Please verify your credentials and try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-950 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-7 sm:p-8 shadow-xl shadow-stone-900/5 animate-fade-up">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-950 text-amber-100">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="font-serif-display text-2xl text-slate-950 leading-none block">
                Athenaeum
              </span>
              <span className="text-[11px] uppercase tracking-widest text-slate-400">
                Library Portal
              </span>
            </div>
          </div>

          <div className="mt-6 flex rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 rounded-lg py-2 text-sm font-medium transition-all ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 rounded-lg py-2 text-sm font-medium transition-all ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
          </div>

          {!isFirebaseConfigured && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-xs text-rose-900 flex items-start gap-2.5">
              <Info className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
              <div>
                <p className="font-semibold">Firebase config missing</p>
                <p className="mt-0.5 leading-relaxed">
                  Add your Firebase keys to <code className="font-mono-code bg-white/80 px-1 rounded">frontend/.env</code>.
                </p>
              </div>
            </div>
          )}

          {authError && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
              <Info className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <p className="font-semibold">Backend Sync Notice</p>
                <p className="mt-0.5 leading-relaxed">{authError}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ananya Sharma"
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-emerald-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-900/10"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="reader@university.edu"
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-emerald-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-900/10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-emerald-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-900/10"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-emerald-950 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-emerald-900 transition-colors disabled:opacity-50"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Register as Library Member'}
            </button>
          </form>

          {/* Admin Setup Instructions */}
          <div className="mt-6 border-t border-stone-100 pt-4">
            <button
              type="button"
              onClick={() => setShowAdminGuide((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-800" />
                How to activate a Librarian Admin account
              </span>
              {showAdminGuide ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {showAdminGuide && (
              <ol className="mt-3 space-y-1.5 rounded-xl bg-stone-50 p-3.5 text-xs text-slate-600 list-decimal list-inside leading-relaxed">
                <li>Create an account using the <strong>Create Account</strong> tab above.</li>
                <li>Once signed in to the Member Portal, click <strong>Librarian Admin Setup</strong> in the sidebar.</li>
                <li>Enter your <code className="font-mono-code text-[11px]">ADMIN_BOOTSTRAP_SECRET</code> from <code className="font-mono-code text-[11px]">backend/.env</code> to elevate your role immediately.</li>
              </ol>
            )}
          </div>
        </div>
      </div>

      <p className="mt-8 text-center text-xs text-slate-400">
        Athenaeum Library Management System
      </p>
    </div>
  );
}
