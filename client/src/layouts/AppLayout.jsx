import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { USER_ROLES } from '../constants/roles.js';

function AppLayout({ children }) {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef(null);

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
    setMobileMenuOpen(false);
  };

  // Close mobile menu on outside click
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleClick = (event) => {
      if (!headerRef.current) return;
      if (!headerRef.current.contains(event.target)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('touchstart', handleClick);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('touchstart', handleClick);
    };
  }, [mobileMenuOpen]);

  const primaryPath = (() => {
    if (!user) return '/';
    if (user.role === USER_ROLES.EXECUTIVE || user.role === USER_ROLES.RESTAURANT_OWNER) {
      return '/executive';
    }
    if (
      user.role === USER_ROLES.RESTAURANT_MANAGER ||
      user.role === USER_ROLES.SUPERVISOR ||
      user.role === USER_ROLES.KITCHEN_MANAGER
    ) {
      return '/management';
    }
    if (user.role === USER_ROLES.INVENTORY_MANAGER) {
      return '/inventory';
    }
    return '/team';
  })();

  const roleLinks = (() => {
    if (!user) return [];
    const links = [];

    if (
      user.role === USER_ROLES.EXECUTIVE ||
      user.role === USER_ROLES.RESTAURANT_OWNER
    ) {
      links.push(
        { to: '/executive', label: 'Executive' },
        { to: '/management', label: 'Management' },
        { to: '/inventory', label: 'Inventory' },
      );
    } else if (
      user.role === USER_ROLES.RESTAURANT_MANAGER ||
      user.role === USER_ROLES.SUPERVISOR ||
      user.role === USER_ROLES.KITCHEN_MANAGER
    ) {
      links.push(
        { to: '/management', label: 'Management' },
        { to: '/inventory', label: 'Inventory' },
        { to: '/team', label: 'Team' },
      );
    } else if (user.role === USER_ROLES.INVENTORY_MANAGER) {
      links.push(
        { to: '/inventory', label: 'Inventory' },
        { to: '/management', label: 'Management' },
      );
    } else {
      // Frontline staff
      links.push({ to: '/team', label: 'Team' });
      if (user.role === USER_ROLES.WAITER) {
        links.push({ to: '/waiter/orders', label: 'Orders' });
      }
      if (user.role === USER_ROLES.CHEF || user.role === USER_ROLES.KITCHEN_MANAGER) {
        links.push({ to: '/kitchen/tracker', label: 'Kitchen' });
      }
      if (user.role === USER_ROLES.BARISTA) {
        links.push({ to: '/barista/queue', label: 'Bar' });
      }
    }
    return links;
  })();

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header ref={headerRef} className="border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to={primaryPath} className="group flex items-center gap-2 sm:gap-3 transition-opacity hover:opacity-80">
              <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-amber-500/10">
                <span className="text-lg sm:text-xl">🍽️</span>
              </div>
              <div className="leading-tight">
                <p className="text-sm sm:text-base font-bold tracking-tight text-amber-600">
                  nOperate
                </p>
                <p className="hidden sm:block text-xs text-gray-600">
                  Restaurant Operational Portal
                </p>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-3 text-sm">
              <Link
                to="/"
                className="rounded-lg px-3 py-1.5 text-gray-700 transition-colors hover:bg-gray-100 hover:text-amber-600"
              >
                Portal
              </Link>

              {isAuthenticated &&
                roleLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="rounded-lg px-3 py-1.5 text-gray-700 transition-colors hover:bg-gray-100 hover:text-amber-600"
                  >
                    {link.label}
                  </Link>
                ))}

              {isAuthenticated ? (
                <>
                  <Link
                    to={primaryPath}
                    className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-amber-700 transition-all duration-200 hover:bg-amber-500/20 hover:border-amber-500/50"
                  >
                    <span className="hidden sm:inline">{user?.role?.replace('_', ' ')}</span>
                    <span className="sm:hidden">Dashboard</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-xl border border-gray-300 bg-gray-50 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-gray-700 transition-all duration-200 hover:bg-gray-100"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-amber-700 transition-all duration-200 hover:bg-amber-500/20 hover:border-amber-500/50"
                >
                  Login
                </Link>
              )}
            </nav>

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden rounded-lg p-2 text-gray-700 hover:bg-gray-100 transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <div className="md:hidden border-t border-gray-200 py-4 space-y-3">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100 hover:text-amber-600"
              >
                Portal
              </Link>
              {isAuthenticated ? (
                <>
                  {roleLinks.map((link) => (
                    <Link
                      key={link.to}
                      to={link.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block rounded-lg px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100 hover:text-amber-600"
                    >
                      {link.label}
                    </Link>
                  ))}
                  <Link
                    to={primaryPath}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm font-medium text-amber-700 transition-all duration-200 hover:bg-amber-500/20"
                  >
                    {user?.role?.replace('_', ' ')}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left rounded-xl border border-gray-300 bg-gray-50 px-3 py-2 text-sm font-medium text-gray-700 transition-all duration-200 hover:bg-gray-100"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm font-medium text-amber-700 transition-all duration-200 hover:bg-amber-500/20"
                >
                  Login
                </Link>
              )}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">{children}</main>
    </div>
  );
}

export default AppLayout;


