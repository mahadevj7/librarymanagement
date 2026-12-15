import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Home,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

function SidebarContent({
  userProfile,
  navItems,
  onCloseMobile,
  onLogout,
}) {
  const profilePath = userProfile?.role === 'admin' ? '/admin/profile' : '/member/profile';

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
        <Link
          to={profilePath}
          onClick={onCloseMobile}
          className="block rounded-xl bg-[#FAF9F6] border border-stone-200/80 p-3 hover:border-emerald-800/40 transition-colors"
        >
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
        </Link>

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

  const { userProfile, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    showToast({ type: 'info', title: 'Signed out', message: 'You have exited your library session.' });
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex">
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        <SidebarContent
          userProfile={userProfile}
          navItems={navItems}
          onCloseMobile={() => setMobileOpen(false)}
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
    </div>
  );
}
