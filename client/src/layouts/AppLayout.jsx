import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { USER_ROLES } from '../constants/roles.js';
import {
  mobileMenuTransition,
  mobileMenuVariants,
  pageTransition,
  pageVariants,
} from '../motion/pageTransitions.js';

function formatRoleLabel(role) {
  if (!role) return '';
  return role
    .split('_')
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(' ');
}

function navLinkActive(pathname, to) {
  if (to === '/') return pathname === '/';
  return pathname === to || pathname.startsWith(`${to}/`);
}

function AppLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const pathname = location.pathname;
  const { isAuthenticated, user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef(null);

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
    setMobileMenuOpen(false);
  };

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

  const primaryPath = useMemo(() => {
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
  }, [user]);

  const roleLinks = useMemo(() => {
    if (!user) return [];
    const r = user.role;

    if (r === USER_ROLES.EXECUTIVE || r === USER_ROLES.RESTAURANT_OWNER) {
      return [
        { to: '/executive', label: 'Executive' },
        { to: '/management', label: 'Management' },
        { to: '/inventory', label: 'Inventory' },
      ];
    }

    if (r === USER_ROLES.RESTAURANT_MANAGER) {
      return [
        { to: '/management', label: 'Management' },
        { to: '/inventory', label: 'Inventory' },
      ];
    }

    if (r === USER_ROLES.SUPERVISOR) {
      return [
        { to: '/management', label: 'Management' },
        { to: '/management/training', label: 'Training' },
        { to: '/inventory', label: 'Inventory' },
      ];
    }

    if (r === USER_ROLES.KITCHEN_MANAGER) {
      return [
        { to: '/management', label: 'Management' },
        { to: '/kitchen/tracker', label: 'Kitchen' },
        { to: '/inventory', label: 'Inventory' },
        { to: '/team', label: 'Team' },
        { to: '/team/training', label: 'Training' },
      ];
    }

    if (r === USER_ROLES.INVENTORY_MANAGER) {
      return [
        { to: '/inventory', label: 'Inventory' },
        { to: '/management', label: 'Management' },
        { to: '/team/training', label: 'Training' },
      ];
    }

    const links = [
      { to: '/team', label: 'Team' },
      { to: '/team/training', label: 'Training' },
    ];
    if (r === USER_ROLES.WAITER) {
      links.push({ to: '/waiter/orders', label: 'Orders' });
    }
    if (r === USER_ROLES.CHEF) {
      links.push({ to: '/kitchen/tracker', label: 'Kitchen' });
    }
    if (r === USER_ROLES.BARISTA) {
      links.push({ to: '/barista/queue', label: 'Bar' });
    }
    return links;
  }, [user]);

  const roleLabel = formatRoleLabel(user?.role);
  const initials = (user?.fullName || roleLabel || 'U')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const navLinkClass = (to) => {
    const active = navLinkActive(pathname, to);
    return [
      'relative rounded-xl px-3 py-2 text-sm font-medium transition-[color,background-color,box-shadow,transform] duration-200 ease-out',
      active
        ? 'bg-gradient-to-r from-amber-500/20 to-amber-600/15 text-amber-900 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.6)] ring-1 ring-amber-400/35'
        : 'text-stone-600 hover:bg-stone-100/90 hover:text-amber-900 active:scale-[0.98]',
    ].join(' ');
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-gray-900">
      <header
        ref={headerRef}
        className="sticky top-0 z-40 border-b border-amber-200/25 bg-gradient-to-b from-white/92 via-white/88 to-amber-50/30 shadow-[0_8px_32px_-12px_rgba(146,64,14,0.12),0_1px_0_0_rgba(255,255,255,0.9)_inset] backdrop-blur-xl"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-[4.25rem] items-center justify-between gap-3 sm:h-16">
            <Link
              to={primaryPath}
              className="group flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3 transition-[opacity,transform] duration-200 ease-out hover:opacity-95 active:scale-[0.99]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400/25 via-amber-500/15 to-amber-700/10 shadow-[0_8px_20px_-6px_rgba(180,83,9,0.35)] ring-1 ring-amber-400/25 transition duration-300 group-hover:shadow-[0_12px_28px_-8px_rgba(180,83,9,0.45)] group-hover:ring-amber-400/40">
                <span className="text-xl leading-none drop-shadow-sm">🍽️</span>
              </div>
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-bold tracking-tight text-amber-800 sm:text-base">
                  nOperate
                </p>
                <p className="hidden truncate text-[11px] text-stone-500 sm:block sm:text-xs">
                  {isAuthenticated && roleLabel ? roleLabel : 'Restaurant portal'}
                </p>
              </div>
            </Link>

            <nav className="hidden min-w-0 flex-1 items-center justify-end gap-1 md:flex lg:gap-1.5">
              {!isAuthenticated && (
                <Link to="/" className={navLinkClass('/')}>
                  Portal
                </Link>
              )}

              {isAuthenticated &&
                roleLinks.map((link) => (
                  <Link key={link.to} to={link.to} className={navLinkClass(link.to)}>
                    {link.label}
                  </Link>
                ))}

              {isAuthenticated ? (
                <div className="ml-2 flex items-center gap-2 pl-2 lg:ml-3 lg:border-l lg:border-stone-200/80">
                  <Link
                    to={primaryPath}
                    className="flex items-center gap-2 rounded-2xl border border-amber-200/60 bg-gradient-to-br from-white to-amber-50/40 py-1 pl-1 pr-3 shadow-sm ring-1 ring-amber-100/80 transition hover:border-amber-300/80 hover:shadow-md"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 text-xs font-bold text-white shadow-inner">
                      {initials}
                    </span>
                    <span className="hidden max-w-[10rem] truncate text-left text-xs font-semibold leading-tight text-stone-800 lg:block">
                      {user?.fullName || 'Account'}
                      <span className="mt-0.5 block font-normal text-stone-500">{roleLabel}</span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-xl border border-stone-300/90 bg-stone-50/90 px-3 py-2 text-xs font-semibold text-stone-700 shadow-sm transition hover:bg-stone-100 active:scale-[0.98] lg:text-sm"
                  >
                    Log out
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="rounded-xl border border-amber-400/40 bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-amber-900/10 transition hover:from-amber-600 hover:to-amber-700 hover:shadow-lg active:scale-[0.98]"
                >
                  Log in
                </Link>
              )}
            </nav>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-xl border border-stone-200/80 bg-white/60 p-2 text-stone-700 shadow-sm backdrop-blur-sm transition hover:bg-amber-50/80 md:hidden"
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

          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                key="mobile-nav"
                variants={mobileMenuVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={mobileMenuTransition}
                className="md:hidden border-t border-amber-200/30 bg-gradient-to-b from-white/95 to-amber-50/20 py-4"
              >
                <div className="flex flex-col gap-1">
                  {!isAuthenticated && (
                    <Link
                      to="/"
                      onClick={() => setMobileMenuOpen(false)}
                      className={`${navLinkClass('/')} block`}
                    >
                      Portal
                    </Link>
                  )}
                  {isAuthenticated ? (
                    <>
                      {roleLinks.map((link) => (
                        <Link
                          key={link.to}
                          to={link.to}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`${navLinkClass(link.to)} block`}
                        >
                          {link.label}
                        </Link>
                      ))}
                      <Link
                        to={primaryPath}
                        onClick={() => setMobileMenuOpen(false)}
                        className="mt-2 flex items-center gap-3 rounded-2xl border border-amber-200/60 bg-gradient-to-br from-white to-amber-50/50 p-3 shadow-sm"
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 text-sm font-bold text-white">
                          {initials}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-stone-900">{user?.fullName || 'Account'}</p>
                          <p className="text-sm text-stone-500">{roleLabel}</p>
                        </div>
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-3 text-left text-sm font-semibold text-stone-800 transition hover:bg-stone-100"
                      >
                        Log out
                      </button>
                    </>
                  ) : (
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="mt-1 block rounded-xl border border-amber-400/40 bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-3 text-center text-sm font-semibold text-white shadow-md"
                    >
                      Log in
                    </Link>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-10 pt-6 text-gray-900 antialiased sm:px-6 sm:pb-14 sm:pt-8 lg:px-8 lg:pb-16 lg:pt-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={pathname}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={pageTransition}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

export default AppLayout;
