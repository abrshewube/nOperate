import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';

function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user, isBootstrapping } = useAuth();

  if (isBootstrapping) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-zinc-300">
        Checking your session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const ok = allowedRoles.includes(user?.role);
    if (!ok) {
      return <Navigate to="/" replace />;
    }
  }

  return children;
}

export default ProtectedRoute;


