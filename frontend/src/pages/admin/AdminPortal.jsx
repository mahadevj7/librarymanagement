import { useCallback, useEffect, useMemo, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { ArrowLeftRight, BarChart3, BookOpen, Sliders, UserCircle, Users } from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import { useToast } from '../../context/useToast';
import {
  fetchBooks,
  fetchLibrarySettings,
  fetchLoans,
  fetchMembers,
} from '../../services/libraryService';
import { DEFAULT_SETTINGS, getOverdueDays } from '../../utils/libraryUtils';

export default function AdminPortal() {
  const { showToast } = useToast();

  const [books, setBooks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loans, setLoans] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [dataLoading, setDataLoading] = useState(true);

  const refreshData = useCallback(async () => {
    try {
      const [booksList, membersList, loansList, policy] = await Promise.all([
        fetchBooks(),
        fetchMembers(),
        fetchLoans(),
        fetchLibrarySettings().catch(() => DEFAULT_SETTINGS),
      ]);
      setBooks(booksList);
      setUsers(membersList);
      setLoans(loansList);
      if (policy) setSettings(policy);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Backend sync error',
        message: err.message || 'Unable to load library data from backend.',
      });
    } finally {
      setDataLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchBooks(),
      fetchMembers(),
      fetchLoans(),
      fetchLibrarySettings().catch(() => DEFAULT_SETTINGS),
    ])
      .then(([booksList, membersList, loansList, policy]) => {
        if (!active) return;
        setBooks(booksList);
        setUsers(membersList);
        setLoans(loansList);
        if (policy) setSettings(policy);
      })
      .catch((err) => {
        if (!active) return;
        showToast({
          type: 'error',
          title: 'Backend sync error',
          message: err.message || 'Unable to load library data from backend.',
        });
      })
      .finally(() => {
        if (active) setDataLoading(false);
      });

    return () => {
      active = false;
    };
  }, [showToast]);

  const overdueCount = useMemo(
    () =>
      loans.filter(
        (l) => l.status !== 'returned' && getOverdueDays(l.dueDate) > 0
      ).length,
    [loans]
  );

  const navItems = useMemo(
    () => [
      { to: '/admin', end: true, label: 'Overview & Analytics', icon: BarChart3 },
      { to: '/admin/books', label: 'Catalog & Books', icon: BookOpen },
      {
        to: '/admin/circulation',
        label: 'Circulation Desk',
        icon: ArrowLeftRight,
        badge: overdueCount,
      },
      { to: '/admin/members', label: 'Members', icon: Users },
      { to: '/admin/settings', label: 'Fine & Policy Settings', icon: Sliders },
      { to: '/admin/profile', label: 'My Profile', icon: UserCircle },
    ],
    [overdueCount]
  );

  return (
    <PortalLayout
      title="Librarian Control Center"
      subtitle="Manage catalog inventory, atomic book circulation, members, and analytics."
      navItems={navItems}
    >
      <Outlet context={{ books, users, loans, settings, dataLoading, refreshData }} />
    </PortalLayout>
  );
}
