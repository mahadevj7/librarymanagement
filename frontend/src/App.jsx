import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import AuthPage from './pages/AuthPage';
import ProfilePage from './pages/ProfilePage';
import AdminPortal from './pages/admin/AdminPortal';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminBooks from './pages/admin/AdminBooks';
import AdminCirculation from './pages/admin/AdminCirculation';
import AdminMembers from './pages/admin/AdminMembers';
import AdminSettings from './pages/admin/AdminSettings';
import MemberPortal from './pages/member/MemberPortal';
import MemberOverview from './pages/member/MemberOverview';
import MemberCatalog from './pages/member/MemberCatalog';
import MemberHistory from './pages/member/MemberHistory';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<AuthPage key="login" initialMode="login" />} />
            <Route path="/register" element={<AuthPage key="register" initialMode="register" />} />

            {/* Librarian / Admin Portal */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRole="admin">
                  <AdminPortal />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="books" element={<AdminBooks />} />
              <Route path="circulation" element={<AdminCirculation />} />
              <Route path="members" element={<AdminMembers />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            {/* Member Portal */}
            <Route
              path="/member"
              element={
                <ProtectedRoute allowedRole="member">
                  <MemberPortal />
                </ProtectedRoute>
              }
            >
              <Route index element={<MemberOverview />} />
              <Route path="catalog" element={<MemberCatalog />} />
              <Route path="history" element={<MemberHistory />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
