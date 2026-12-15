import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Search,
  ShieldCheck,
  Users,
  BarChart3,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { fetchBooks, fetchHealth } from '../services/libraryService';
import { BOOK_CATEGORIES } from '../utils/libraryUtils';

export default function HomePage() {
  const { userProfile } = useAuth();

  const [books, setBooks] = useState([]);
  const [loadingBooks, setLoadingBooks] = useState(true);
  const [backendStatus, setBackendStatus] = useState({
    checked: false,
    online: false,
    firestoreReady: true,
    errorMessage: '',
  });

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    let active = true;

    async function loadPublicData() {
      try {
        const [health, catalog] = await Promise.all([
          fetchHealth(),
          fetchBooks().catch((err) => {
            if (active) {
              setBackendStatus({
                checked: true,
                online: true,
                firestoreReady: false,
                errorMessage: err.message,
              });
            }
            return [];
          }),
        ]);

        if (!active) return;
        setBooks(catalog);
        setBackendStatus((prev) => ({
          checked: true,
          online: Boolean(health?.ok),
          firestoreReady: prev.errorMessage ? false : Boolean(health?.firebaseAdminConfigured),
          errorMessage: prev.errorMessage || '',
        }));
      } catch (err) {
        if (!active) return;
        setBackendStatus({
          checked: true,
          online: false,
          firestoreReady: false,
          errorMessage: err.message,
        });
      } finally {
        if (active) setLoadingBooks(false);
      }
    }

    loadPublicData();
    return () => {
      active = false;
    };
  }, []);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books
      .filter((b) => {
        const matchesQuery =
          !q ||
          (b.title || '').toLowerCase().includes(q) ||
          (b.author || '').toLowerCase().includes(q) ||
          (b.isbn || '').toLowerCase().includes(q);
        const matchesCat =
          selectedCategory === 'all' || b.category === selectedCategory;
        return matchesQuery && matchesCat;
      })
      .slice(0, 6);
  }, [books, search, selectedCategory]);

  const stats = useMemo(() => {
    const totalTitles = books.length;
    const totalCopies = books.reduce((s, b) => s + Number(b.totalCopies || 0), 0);
    const availableCopies = books.reduce((s, b) => s + Number(b.availableCopies || 0), 0);
    return { totalTitles, totalCopies, availableCopies };
  }, [books]);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#FAF9F6]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-950 text-amber-100 shadow-xs transition-transform duration-200 group-hover:scale-105">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="font-serif-display text-2xl tracking-tight text-slate-950 leading-none">
                Athenaeum
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#catalog" className="hover:text-slate-950 transition-colors">
              Live Catalog
            </a>
            <a href="#portals" className="hover:text-slate-950 transition-colors">
              Portals
            </a>
            <a href="#architecture" className="hover:text-slate-950 transition-colors">
              Circulation Rules
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {userProfile ? (
              <Link
                to={userProfile.role === 'admin' ? '/admin' : '/member'}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-950 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-emerald-900 transition-colors"
              >
                Open {userProfile.role === 'admin' ? 'Admin' : 'Member'} Portal
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-stone-200/60 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-950 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-emerald-900 transition-colors"
                >
                  Create Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Backend / Firestore Notice if needed */}
      {backendStatus.checked && (!backendStatus.online || !backendStatus.firestoreReady) && (
        <div className="border-b border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-950">
          <div className="mx-auto flex max-w-7xl items-center gap-2 sm:px-6 lg:px-8">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              {!backendStatus.online
                ? 'Backend API is offline. Start the Express server in backend/ (npm run dev) on port 5000.'
                : backendStatus.errorMessage ||
                  'Firebase Firestore is not ready yet. Create your Firestore database in Firebase Console.'}
            </span>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-stone-200/80">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(6,78,59,0.06),transparent_45%)]"
        />

        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    backendStatus.online ? 'bg-emerald-700' : 'bg-amber-500'
                  }`}
                />
                Firebase Auth · Express API · Cloud Firestore Transactions
              </div>

              <h1 className="mt-6 font-serif-display text-5xl tracking-tight text-slate-950 sm:text-6xl lg:text-[4.25rem] lg:leading-[1.03]">
                Quiet precision for{' '}
                <span className="italic text-emerald-900">modern libraries.</span>
              </h1>

              <p className="mt-5 max-w-2xl text-base sm:text-lg text-slate-600 leading-relaxed">
                Manage your entire collection, member privileges, and loan circulation
                from one calm, editorial workspace. Powered by real-time Firebase
                Authentication, Express APIs, and atomic Firestore transactions.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {userProfile ? (
                  <Link
                    to={userProfile.role === 'admin' ? '/admin' : '/member'}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-950 px-5 py-3 text-sm font-medium text-white shadow-sm hover:bg-emerald-900 transition-all duration-200 hover:-translate-y-0.5"
                  >
                    Go to {userProfile.role === 'admin' ? 'Librarian Suite' : 'Member Portal'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-950 px-5 py-3 text-sm font-medium text-white shadow-sm hover:bg-emerald-900 transition-all duration-200 hover:-translate-y-0.5"
                    >
                      Sign In to Portal
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-medium text-slate-800 hover:bg-stone-50 transition-all duration-200 hover:-translate-y-0.5"
                    >
                      Register as Member
                    </Link>
                  </>
                )}
                <a
                  href="#catalog"
                  className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-slate-600 hover:text-slate-950 transition-colors"
                >
                  Browse Catalog
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-stone-200/90 pt-7 max-w-lg">
                <div>
                  <p className="text-2xl font-semibold tracking-tight text-slate-950">
                    {stats.totalTitles}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">Live Titles</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold tracking-tight text-slate-950">
                    {stats.availableCopies}
                    <span className="text-sm font-normal text-slate-400">/{stats.totalCopies}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">Copies Ready</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold tracking-tight text-emerald-900">
                    ₹10<span className="text-sm font-normal text-slate-400">/day</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">Auto Fine Engine</p>
                </div>
              </div>
            </div>

            {/* Live Reading Room Snapshot */}
            <div className="lg:col-span-5 animate-fade-up-delay-1">
              <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 shadow-xl shadow-stone-900/5">
                <div className="flex items-center justify-between border-b border-stone-100 pb-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-800">
                      Live Reading Room
                    </p>
                    <h2 className="text-base font-semibold text-slate-900 mt-0.5">
                      Catalog Snapshot
                    </h2>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                      backendStatus.online
                        ? 'bg-emerald-50 border-emerald-200/80 text-emerald-900'
                        : 'bg-stone-100 border-stone-200 text-slate-600'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        backendStatus.online ? 'bg-emerald-600' : 'bg-slate-400'
                      }`}
                    />
                    {backendStatus.online ? 'Live API' : 'Offline'}
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {loadingBooks ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-14 rounded-xl bg-stone-100 animate-pulse"
                      />
                    ))
                  ) : books.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-stone-200 bg-[#FAF9F6] p-6 text-center">
                      <p className="text-sm font-medium text-slate-800">
                        Catalog is currently empty
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Sign in as Librarian Admin and click &ldquo;Load Sample Library Data&rdquo; or add books.
                      </p>
                    </div>
                  ) : (
                    books.slice(0, 4).map((book) => {
                      const isAvailable = Number(book.availableCopies || 0) > 0;
                      return (
                        <div
                          key={book.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-stone-100 bg-[#FAF9F6] px-3.5 py-3 transition-colors hover:border-stone-200"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {book.title}
                            </p>
                            <p className="truncate text-xs text-slate-500 mt-0.5">
                              {book.author} · <span className="text-slate-400">{book.category}</span>
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                              isAvailable
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/70'
                                : 'bg-amber-50 text-amber-800 border border-amber-200/70'
                            }`}
                          >
                            {isAvailable
                              ? `${book.availableCopies} available`
                              : 'All issued'}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between rounded-xl bg-emerald-950 px-4 py-3 text-white">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="h-4.5 w-4.5 text-amber-200 shrink-0" />
                    <span className="text-xs text-emerald-100">
                      Transactional stock &amp; loan validation
                    </span>
                  </div>
                  <Link
                    to={userProfile ? (userProfile.role === 'admin' ? '/admin' : '/member') : '/login'}
                    className="text-xs font-semibold text-amber-200 hover:text-white transition-colors shrink-0"
                  >
                    {userProfile ? 'Open portal →' : 'Sign in →'}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-800">
              Collection Discovery
            </p>
            <h2 className="mt-1.5 font-serif-display text-3xl sm:text-4xl text-slate-950">
              Explore the Catalog
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 max-w-xl">
              Search live Firestore inventory by title, author, or ISBN and verify shelf availability.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, author, ISBN..."
              className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-900/10"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              selectedCategory === 'all'
                ? 'bg-emerald-950 text-white'
                : 'border border-stone-200 bg-white text-slate-600 hover:bg-stone-100'
            }`}
          >
            All Subjects
          </button>
          {BOOK_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                selectedCategory === cat
                  ? 'bg-emerald-950 text-white'
                  : 'border border-stone-200 bg-white text-slate-600 hover:bg-stone-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Books Grid */}
        {loadingBooks ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-44 rounded-2xl border border-stone-200 bg-white animate-pulse"
              />
            ))}
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-stone-300 bg-white/70 p-12 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-3 text-sm font-medium text-slate-800">
              {books.length === 0 ? 'No books in Firestore catalog yet' : 'No matching books found'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {books.length === 0
                ? 'Sign in as Librarian Admin to add books or load sample library data.'
                : 'Try clearing your search query or selecting another subject category.'}
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredBooks.map((book) => {
              const available = Number(book.availableCopies || 0) > 0;
              return (
                <article
                  key={book.id}
                  className="group relative flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md hover:shadow-stone-900/5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-stone-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                        {book.category}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          available
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/70'
                            : 'bg-rose-50 text-rose-700 border border-rose-200/70'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            available ? 'bg-emerald-600' : 'bg-rose-500'
                          }`}
                        />
                        {available ? `${book.availableCopies} Available` : 'Checked Out'}
                      </span>
                    </div>

                    <h3 className="mt-4 text-base font-semibold text-slate-900 leading-snug group-hover:text-emerald-950 transition-colors">
                      {book.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">{book.author}</p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-3.5 text-xs text-slate-500">
                    <span className="font-mono-code text-[11px]">ISBN {book.isbn}</span>
                    <span>
                      {book.publishedYear} · {book.availableCopies}/{book.totalCopies} copies
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Dual Portals Section */}
      <section id="portals" className="border-t border-stone-200/80 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-800">
              Role-Separated Workspace
            </p>
            <h2 className="mt-1.5 font-serif-display text-3xl sm:text-4xl text-slate-950">
              Two tailored portals, one shared ledger.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-7 transition-all duration-200 hover:border-emerald-900/30">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-950 text-amber-100">
                <Layers className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-xl font-semibold text-slate-950">
                Librarian &amp; Admin Suite
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Complete operational control over catalog inventory, member eligibility, atomic check-outs, and fine settlements.
              </p>

              <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-800 shrink-0" />
                  Full catalog CRUD with active-loan deletion guardrails
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-800 shrink-0" />
                  Atomic Issue &amp; Return via Firestore <code className="font-mono-code text-xs bg-stone-200/70 px-1.5 py-0.5 rounded">runTransaction</code>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-800 shrink-0" />
                  KPI analytics, most-borrowed rankings &amp; CSV report export
                </li>
              </ul>

              <div className="mt-7">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-950 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 transition-colors"
                >
                  Admin Sign In
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-7 transition-all duration-200 hover:border-emerald-900/30">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white border border-stone-200 text-emerald-950">
                <BookMarked className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-xl font-semibold text-slate-950">
                Member Reading Portal
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                A distraction-free experience for patrons to discover books, track due dates, and monitor borrowing standing.
              </p>

              <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-800 shrink-0" />
                  Real-time search &amp; availability filtering across all shelves
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-800 shrink-0" />
                  Active loan cards with countdown &amp; overdue status badges
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-800 shrink-0" />
                  Transparent borrowing history and fine ledger tracking
                </li>
              </ul>

              <div className="mt-7">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 hover:bg-stone-100 transition-colors"
                >
                  Create Member Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Circulation Rules Strip */}
      <section id="architecture" className="border-t border-stone-200/80 bg-[#FAF9F6] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:grid-cols-3">
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <Users className="h-5 w-5 text-emerald-900" />
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                3-Book Borrowing Cap
              </h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Members can hold up to 3 concurrent active loans. Suspended accounts or unpaid fines above ₹100 are blocked automatically.
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <Clock className="h-5 w-5 text-emerald-900" />
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                Automated ₹10/Day Fines
              </h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Returning past the due timestamp automatically computes days overdue, updates member balances, and tracks paid status.
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <BarChart3 className="h-5 w-5 text-emerald-900" />
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                Audit-Ready Reporting
              </h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Real-time collection metrics, most-borrowed book rankings, overdue tracking, and downloadable CSV snapshots.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-stone-200/80 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-emerald-900" />
            <span className="font-medium text-slate-800">Athenaeum LMS</span>
            <span>· React, Express &amp; Firebase</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-slate-900 transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-slate-900 transition-colors">
              Register Member
            </Link>
            <span className="font-mono-code text-[11px] text-slate-400">
              {backendStatus.online ? 'API Connected' : 'API Disconnected'}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
