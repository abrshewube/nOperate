import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

const TABS = [
  { path: '/inventory', label: 'Dashboard', end: true, Icon: IconChart },
  { path: '/inventory/sales', label: 'Items sold', end: false, Icon: IconReceipt },
  { path: '/inventory/menu', label: 'Menu items', end: false, Icon: IconUtensils },
  { path: '/inventory/materials', label: 'Material stock', end: false, Icon: IconCube },
  { path: '/inventory/units', label: 'Units', end: false, Icon: IconScale },
];

function IconChart({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6m4 6V9m4 10V5M5 19h14a1 1 0 001-1V6a1 1 0 00-1-1H5a1 1 0 00-1 1v12a1 1 0 001 1z" />
    </svg>
  );
}

function IconReceipt({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
    </svg>
  );
}

function IconUtensils({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
    </svg>
  );
}

function IconCube({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    </svg>
  );
}

function IconScale({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
    </svg>
  );
}

function IconInventory({ className = 'h-7 w-7' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
    </svg>
  );
}

export default function InventoryLayout() {
  const location = useLocation();
  const { user, restaurant } = useAuth();

  const roleLabel = user?.role
    ? user.role
        .split('_')
        .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
        .join(' ')
    : '';

  return (
    <div className="mx-auto w-full max-w-4xl xl:max-w-5xl space-y-8">
      <header className="relative overflow-hidden rounded-[1.75rem] border border-stone-200/90 bg-gradient-to-b from-stone-50/90 via-white to-amber-50/15 px-6 py-8 shadow-[0_1px_0_0_rgba(255,255,255,0.8)_inset,0_20px_50px_-28px_rgba(120,53,15,0.1)] sm:px-10 sm:py-9">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_-10%,rgba(251,191,36,0.08),transparent)]" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-lg shadow-amber-500/25 ring-4 ring-white">
              <IconInventory className="h-7 w-7" />
            </div>
            <div>
              <p className="text-[13px] font-medium text-stone-500">Stock &amp; sales</p>
              <h1 className="mt-1 text-xl font-semibold tracking-tight text-stone-900 sm:text-2xl">
                {restaurant?.name ?? 'Restaurant'}
              </h1>
              <p className="mt-1.5 text-sm text-stone-600">
                <span className="font-medium text-stone-800">{user?.fullName}</span>
                {roleLabel ? (
                  <>
                    <span className="mx-2 text-stone-300">·</span>
                    <span>{roleLabel}</span>
                  </>
                ) : null}
              </p>
            </div>
          </div>
        </div>
      </header>

      <nav
        className="flex flex-wrap justify-center gap-2 rounded-2xl border border-amber-100/90 bg-gradient-to-b from-white to-amber-50/30 p-2 shadow-sm"
        aria-label="Inventory sections"
      >
        {TABS.map((tab) => {
          const isActive = tab.end
            ? location.pathname === tab.path
            : location.pathname.startsWith(tab.path);
          const TabIcon = tab.Icon;
          return (
            <Link
              key={tab.path}
              to={tab.path}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all sm:min-w-0 ${
                isActive
                  ? 'bg-white text-amber-900 shadow-md ring-1 ring-amber-300/70'
                  : 'border border-transparent text-stone-600 hover:border-amber-200/80 hover:bg-white/90 hover:text-stone-900'
              }`}
            >
              <span className={isActive ? 'text-amber-600' : 'text-stone-400'}>
                <TabIcon className="h-4 w-4" />
              </span>
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <Outlet />
    </div>
  );
}
