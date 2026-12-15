import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function ProtectedRoute({ allowedRole, children }) {
  const { userProfile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-900 border-t-transparent" />
          <p className="text-sm font-medium text-slate-600">Loading library portal...</p>
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && userProfile.role !== allowedRole) {
    const fallback = userProfile.role === 'admin' ? '/admin' : '/member';
    return <Navigate to={fallback} replace />;
  }

  return children;
}
