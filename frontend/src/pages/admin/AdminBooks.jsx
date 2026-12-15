import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Edit3, Plus, Trash2, X, BookOpen } from 'lucide-react';
import BookFilters from '../../components/BookFilters';
import ConfirmModal from '../../components/ConfirmModal';
import { useToast } from '../../context/useToast';
import { createBook, deleteBook, updateBook } from '../../services/libraryService';
import { BOOK_CATEGORIES } from '../../utils/libraryUtils';

const EMPTY_FORM = {
  title: '',
  author: '',
  isbn: '',
  category: BOOK_CATEGORIES[0],
  publishedYear: new Date().getFullYear(),
  totalCopies: 3,
};

export default function AdminBooks() {
  const { books, refreshData } = useOutletContext();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [availability, setAvailability] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter((b) => {
      const matchesSearch =
        !q ||
        (b.title || '').toLowerCase().includes(q) ||
        (b.author || '').toLowerCase().includes(q) ||
        (b.isbn || '').toLowerCase().includes(q);
      const matchesCat = category === 'all' || b.category === category;
      const matchesAvail =
        availability === 'all' || Number(b.availableCopies || 0) > 0;
      return matchesSearch && matchesCat && matchesAvail;
    });
  }, [books, search, category, availability]);

  const openCreateModal = () => {
    setEditingBook(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (book) => {
    setEditingBook(book);
    setForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      category: book.category,
      publishedYear: book.publishedYear,
      totalCopies: book.totalCopies,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingBook) {
        await updateBook(editingBook.id, form);
        showToast({
          type: 'success',
          title: 'Book updated',
          message: `"${form.title}" has been updated in Firestore.`,
        });
      } else {
        await createBook(form);
        showToast({
          type: 'success',
          title: 'Book added',
          message: `"${form.title}" added with ${form.totalCopies} copy/copies.`,
        });
      }
      await refreshData();
      setModalOpen(false);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Save failed',
        message: err.message || 'Unable to save book.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteBook(deleteTarget.id);
      await refreshData();
      showToast({
        type: 'success',
        title: 'Book removed',
        message: `"${deleteTarget.title}" was deleted from the catalog.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Cannot delete book',
        message: err.message,
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Catalog Inventory</h2>
          <p className="text-xs text-slate-500">
            Add, edit, or retire books. Books with active issued copies cannot be deleted.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-950 px-4 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-emerald-900 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add New Book
        </button>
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

      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Title &amp; Author</th>
                <th className="px-4 py-3.5">ISBN</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Year</th>
                <th className="px-4 py-3.5">Copies</th>
                <th className="px-4 py-3.5">Borrows</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {filteredBooks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                    <BookOpen className="mx-auto h-7 w-7 text-slate-300 mb-2" />
                    No books match your filters.
                  </td>
                </tr>
              ) : (
                filteredBooks.map((book) => {
                  const hasIssuedCopies = book.availableCopies < book.totalCopies;
                  return (
                    <tr key={book.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{book.title}</p>
                        <p className="text-xs text-slate-500">{book.author}</p>
                      </td>
                      <td className="px-4 py-3.5 font-mono-code text-xs text-slate-600">
                        {book.isbn}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-md bg-stone-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                          {book.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">{book.publishedYear}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            book.availableCopies > 0
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/70'
                              : 'bg-rose-50 text-rose-700 border border-rose-200/70'
                          }`}
                        >
                          {book.availableCopies} / {book.totalCopies} avail
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono-code text-xs text-slate-600">
                        {book.borrowCount || 0}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(book)}
                            className="rounded-lg border border-stone-200 p-1.5 text-slate-600 hover:bg-stone-100 hover:text-slate-900 transition-colors"
                            title="Edit book"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (hasIssuedCopies) {
                                showToast({
                                  type: 'warning',
                                  title: 'Book currently issued',
                                  message: `Cannot delete "${book.title}" while ${
                                    book.totalCopies - book.availableCopies
                                  } copy/copies are checked out.`,
                                });
                                return;
                              }
                              setDeleteTarget(book);
                            }}
                            className={`rounded-lg border p-1.5 transition-colors ${
                              hasIssuedCopies
                                ? 'border-stone-200 text-slate-300 cursor-not-allowed'
                                : 'border-stone-200 text-rose-600 hover:bg-rose-50 hover:border-rose-200'
                            }`}
                            title={
                              hasIssuedCopies
                                ? 'Cannot delete while copies are issued'
                                : 'Delete book'
                            }
                          >
                            <Trash2 className="h-4 w-4" />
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

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl animate-fade-up">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <h3 className="text-base font-semibold text-slate-900">
                {editingBook ? 'Edit Book Details' : 'Add Book to Catalog'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Book Title
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2 text-sm focus:border-emerald-800 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Author
                  </label>
                  <input
                    type="text"
                    required
                    value={form.author}
                    onChange={(e) => setForm({ ...form, author: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2 text-sm focus:border-emerald-800 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ISBN
                  </label>
                  <input
                    type="text"
                    required
                    value={form.isbn}
                    onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2 font-mono-code text-sm focus:border-emerald-800 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm focus:border-emerald-800 focus:bg-white focus:outline-none"
                  >
                    {BOOK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Published Year
                  </label>
                  <input
                    type="number"
                    required
                    min={1450}
                    max={2100}
                    value={form.publishedYear}
                    onChange={(e) =>
                      setForm({ ...form, publishedYear: e.target.value })
                    }
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2 text-sm focus:border-emerald-800 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Total Copies
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={500}
                    value={form.totalCopies}
                    onChange={(e) => setForm({ ...form, totalCopies: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2 text-sm focus:border-emerald-800 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-950 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingBook ? 'Save Changes' : 'Create Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Book from Catalog"
        description={
          deleteTarget
            ? `Permanently remove "${deleteTarget.title}" (ISBN ${deleteTarget.isbn})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Book"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
