import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingState } from './StateViews';

const VALID_ROLES = ['student', 'technician', 'warden', 'admin'];

export function ProtectedRoute({ allowedRoles, children }) {
  const { session, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="workspace-main">
        <LoadingState rows={4} />
      </div>
    );
  }

  if (!session || !profile || !VALID_ROLES.includes(profile.role)) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    return <Navigate to={`/${profile.role}`} replace />;
  }

  return children;
}
