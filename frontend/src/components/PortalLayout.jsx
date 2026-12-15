import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Home,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

function SidebarContent({
  userProfile,
  navItems,
  onCloseMobile,
  onOpenElevate,
  onLogout,
}) {
  return (
    <div className="flex h-full flex-col justify-between bg-white border-r border-stone-200/90">
      <div>
        <div className="flex items-center justify-between px-5 py-5 border-b border-stone-200/80">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-950 text-amber-100 shadow-xs transition-transform duration-200 group-hover:scale-105">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="font-serif-display text-xl tracking-tight text-slate-950 block leading-none">
                Athenaeum
              </span>
              <span className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
                {userProfile?.role === 'admin' ? 'Librarian Suite' : 'Member Portal'}
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-stone-100 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-5 px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-emerald-950 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-stone-100 hover:text-slate-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3">
                      <Icon className={`h-4 w-4 ${isActive ? 'text-amber-200' : 'text-slate-400'}`} />
                      {item.label}
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          isActive
                            ? 'bg-white/15 text-white'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-stone-200/80 space-y-3">
        <div className="rounded-xl bg-[#FAF9F6] border border-stone-200/80 p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-900/10 text-emerald-900 font-semibold text-sm">
              {userProfile?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">
                {userProfile?.name}
              </p>
              <p className="truncate font-mono-code text-[11px] text-slate-500">
                {userProfile?.memberId}
              </p>
            </div>
            {userProfile?.role === 'admin' && (
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-800" title="Admin" />
            )}
          </div>
        </div>

        {userProfile?.role !== 'admin' && (
          <button
            type="button"
            onClick={onOpenElevate}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-slate-700 hover:bg-stone-100 transition-colors"
          >
            <KeyRound className="h-3.5 w-3.5 text-emerald-800" />
            Librarian Admin Setup
          </button>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Link
            to="/"
            className="flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-stone-50 transition-colors"
          >
            <Home className="h-3.5 w-3.5" />
            Home
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PortalLayout({ title, subtitle, navItems, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [elevateOpen, setElevateOpen] = useState(false);
  const [adminSecret, setAdminSecret] = useState('');
  const [promoting, setPromoting] = useState(false);

  const { userProfile, promoteSelfToAdmin, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    showToast({ type: 'info', title: 'Signed out', message: 'You have exited your library session.' });
    navigate('/');
  };

  const handlePromote = async (e) => {
    e.preventDefault();
    setPromoting(true);
    try {
      await promoteSelfToAdmin(adminSecret.trim());
      showToast({
        type: 'success',
        title: 'Admin access granted',
        message: 'Your account has been elevated to Librarian Admin.',
      });
      setElevateOpen(false);
      setAdminSecret('');
      navigate('/admin');
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Verification failed',
        message: err.message || 'Invalid admin bootstrap secret.',
      });
    } finally {
      setPromoting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex">
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        <SidebarContent
          userProfile={userProfile}
          navItems={navItems}
          onCloseMobile={() => setMobileOpen(false)}
          onOpenElevate={() => setElevateOpen(true)}
          onLogout={handleLogout}
        />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">
            <SidebarContent
              userProfile={userProfile}
              navItems={navItems}
              onCloseMobile={() => setMobileOpen(false)}
              onOpenElevate={() => {
                setMobileOpen(false);
                setElevateOpen(true);
              }}
              onLogout={handleLogout}
            />
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF9F6]/90 backdrop-blur-md">
          <div className="flex items-center justify-between px-4 py-4 sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-stone-200 bg-white p-2 text-slate-700 hover:bg-stone-50 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{subtitle}</p>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Promote to Admin Modal */}
      {elevateOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl animate-fade-up">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                Activate Librarian Admin Role
              </h3>
              <button
                type="button"
                onClick={() => setElevateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-xs text-slate-600 leading-relaxed">
              Enter the <code className="font-mono-code bg-stone-100 px-1 rounded">ADMIN_BOOTSTRAP_SECRET</code> configured in your{' '}
              <code className="font-mono-code bg-stone-100 px-1 rounded">backend/.env</code> file to promote your account to Librarian Admin.
            </p>
            <form onSubmit={handlePromote} className="mt-4 space-y-4">
              <input
                type="password"
                required
                value={adminSecret}
                onChange={(e) => setAdminSecret(e.target.value)}
                placeholder="Enter ADMIN_BOOTSTRAP_SECRET"
                className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-emerald-800 focus:bg-white focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setElevateOpen(false)}
                  className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={promoting}
                  className="rounded-xl bg-emerald-950 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-900 disabled:opacity-50"
                >
                  {promoting ? 'Activating...' : 'Promote to Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
