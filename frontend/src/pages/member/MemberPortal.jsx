import { useCallback, useEffect, useMemo, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { BookMarked, History, Library, UserCircle } from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import { useAuth } from '../../context/useAuth';
import { useToast } from '../../context/useToast';
import { fetchBooks, fetchLibrarySettings, fetchLoans } from '../../services/libraryService';
import { DEFAULT_SETTINGS, getOverdueDays } from '../../utils/libraryUtils';

export default function MemberPortal() {
  const { userProfile, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [books, setBooks] = useState([]);
  const [loans, setLoans] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const refreshMemberData = useCallback(async () => {
    if (!userProfile?.uid) return;
    try {
      const [booksList, loansList, policy] = await Promise.all([
        fetchBooks(),
        fetchLoans(),
        fetchLibrarySettings().catch(() => DEFAULT_SETTINGS),
        refreshProfile(),
      ]);
      setBooks(booksList);
      setLoans(loansList);
      if (policy) setSettings(policy);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Sync error',
        message: err.message || 'Unable to load member data.',
      });
    } finally {
      setLoading(false);
    }
  }, [userProfile?.uid, refreshProfile, showToast]);

  useEffect(() => {
    if (!userProfile?.uid) return;
    let active = true;
    Promise.all([
      fetchBooks(),
      fetchLoans(),
      fetchLibrarySettings().catch(() => DEFAULT_SETTINGS),
    ])
      .then(([booksList, loansList, policy]) => {
        if (!active) return;
        setBooks(booksList);
        setLoans(loansList);
        if (policy) setSettings(policy);
      })
      .catch((err) => {
        if (!active) return;
        showToast({
          type: 'error',
          title: 'Sync error',
          message: err.message || 'Unable to load member data.',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userProfile?.uid, showToast]);

  const overdueCount = useMemo(
    () =>
      loans.filter(
        (l) => l.status !== 'returned' && getOverdueDays(l.dueDate) > 0
      ).length,
    [loans]
  );

  const navItems = useMemo(
    () => [
      {
        to: '/member',
        end: true,
        label: 'My Loans & Fines',
        icon: BookMarked,
        badge: overdueCount,
      },
      { to: '/member/catalog', label: 'Browse Catalog', icon: Library },
      { to: '/member/history', label: 'Loan History', icon: History },
      { to: '/member/profile', label: 'My Profile', icon: UserCircle },
    ],
    [overdueCount]
  );

  return (
    <PortalLayout
      title="Member Reading Portal"
      subtitle="Track your active books, due countdowns, fines, and library catalog."
      navItems={navItems}
    >
      <Outlet context={{ books, loans, settings, loading, userProfile, refreshMemberData }} />
    </PortalLayout>
  );
}
