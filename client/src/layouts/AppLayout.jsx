import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

function AppLayout({ children }) {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const primaryPath = (() => {
    if (!user) return '/';
    if (user.role === 'EXECUTIVE' || user.role === 'RESTAURANT_OWNER') {
      return '/executive';
    }
    if (
      user.role === 'RESTAURANT_MANAGER' ||
      user.role === 'SUPERVISOR' ||
      user.role === 'KITCHEN_MANAGER' ||
      user.role === 'INVENTORY_MANAGER'
    ) {
      return '/management';
    }
    return '/team';
  })();

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-950 via-stone-900 to-zinc-900 text-zinc-100">
      <header className="border-b border-stone-800 bg-stone-950/60 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to={primaryPath} className="flex items-center gap-2">
            <span className="rounded-lg bg-amber-600/10 p-2 text-amber-400">
              🍽️
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-wide text-amber-400">
                nOperate
              </p>
              <p className="text-xs text-zinc-400">
                Restaurant Operational Portal
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-3 text-xs md:text-sm">
            <Link
              to="/"
              className="hidden text-zinc-300 hover:text-amber-300 md:inline"
            >
              Portal
            </Link>

            {isAuthenticated ? (
              <>
                <Link
                  to={primaryPath}
                  className="rounded-full border border-amber-500/40 px-3 py-1 text-amber-300 hover:bg-amber-500/10"
                >
                  {user?.role?.replace('_', ' ')}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-full border border-stone-700 px-3 py-1 text-zinc-300 hover:bg-stone-800/80"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="rounded-full border border-amber-500/40 px-3 py-1 text-amber-300 hover:bg-amber-500/10"
              >
                Login
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
    </div>
  );
}

export default AppLayout;


