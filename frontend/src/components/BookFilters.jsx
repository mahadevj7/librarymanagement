import { Search, SlidersHorizontal, X } from 'lucide-react';
import { BOOK_CATEGORIES } from '../utils/libraryUtils';

export default function BookFilters({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  availability,
  onAvailabilityChange,
  categories = BOOK_CATEGORIES,
  totalResults,
}) {
  const hasActiveFilter = search || category !== 'all' || availability !== 'all';

  return (
    <div className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-xs">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by book title, author, or ISBN..."
            className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] py-2.5 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-900/10 transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-stone-200/60 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-400 hidden sm:block" />
            <select
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              aria-label="Filter by category"
              className="rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2.5 text-sm text-slate-700 focus:border-emerald-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-900/10"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <select
            value={availability}
            onChange={(e) => onAvailabilityChange(e.target.value)}
            aria-label="Filter by availability"
            className="rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2.5 text-sm text-slate-700 focus:border-emerald-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-900/10"
          >
            <option value="all">All Availability</option>
            <option value="available">Available Now</option>
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onCategoryChange('all');
                onAvailabilityChange('all');
              }}
              className="rounded-xl border border-stone-200 px-3 py-2.5 text-xs font-medium text-slate-600 hover:bg-stone-100 transition-colors"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {typeof totalResults === 'number' && (
        <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <strong className="font-medium text-slate-800">{totalResults}</strong>{' '}
            {totalResults === 1 ? 'title' : 'titles'}
          </span>
        </div>
      )}
    </div>
  );
}
