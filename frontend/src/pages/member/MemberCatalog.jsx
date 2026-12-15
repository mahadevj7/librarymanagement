import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import BookFilters from '../../components/BookFilters';

export default function MemberCatalog() {
  const { books, loading } = useOutletContext();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [availability, setAvailability] = useState('all');

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter((b) => {
      const matchesSearch =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q);
      const matchesCat = category === 'all' || b.category === category;
      const matchesAvail =
        availability === 'all' || Number(b.availableCopies || 0) > 0;
      return matchesSearch && matchesCat && matchesAvail;
    });
  }, [books, search, category, availability]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Library Catalog</h2>
        <p className="text-xs text-slate-500">
          Search across all titles by title, author, or ISBN. Visit the circulation desk to borrow available books.
        </p>
      </div>

      <BookFilters
        search={search}
        onSearchChange={setSearch}
        category={category}
        onCategoryChange={setCategory}
        availability={availability}
        onAvailabilityChange={setAvailability}
        totalResults={filteredBooks.length}
      />

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 rounded-2xl border border-stone-200 bg-white animate-pulse" />
          ))}
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-800">No books match your query</p>
          <p className="mt-1 text-xs text-slate-500">
            Adjust your search or category filter to discover more titles.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBooks.map((book) => {
            const isAvailable = Number(book.availableCopies || 0) > 0;
            return (
              <article
                key={book.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-stone-900/5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-stone-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                      {book.category}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        isAvailable
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/70'
                          : 'bg-rose-50 text-rose-700 border border-rose-200/70'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isAvailable ? 'bg-emerald-600' : 'bg-rose-500'
                        }`}
                      />
                      {isAvailable
                        ? `${book.availableCopies} Available`
                        : 'All Copies Issued'}
                    </span>
                  </div>

                  <h3 className="mt-4 text-base font-semibold text-slate-900 leading-snug">
                    {book.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">{book.author}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-3.5 text-xs text-slate-500">
                  <span className="font-mono-code text-[11px]">ISBN {book.isbn}</span>
                  <span>
                    {book.publishedYear} · {book.availableCopies}/{book.totalCopies}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
