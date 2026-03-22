import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

const TABS = [
  { path: '/inventory', label: 'Dashboard', end: true },
  { path: '/inventory/sales', label: 'Items sold', end: false },
  { path: '/inventory/menu', label: 'Menu items', end: false },
  { path: '/inventory/materials', label: 'Material stock', end: false },
  { path: '/inventory/units', label: 'Units', end: false },
];

export default function InventoryLayout() {
  const location = useLocation();
  const { user, restaurant } = useAuth();

  return (
    <div className="space-y-6">
      <header className="rounded-3xl bg-gradient-to-br from-emerald-500/10 via-white to-teal-600/10 border border-emerald-200/60 p-5 sm:p-6 shadow-lg">
        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
          Inventory
        </p>
        <h1 className="mt-1 text-xl sm:text-2xl font-bold text-gray-900">
          {restaurant?.name ?? 'Restaurant'} · Inventory
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          {user?.fullName} · {user?.role?.replace('_', ' ')}
        </p>
      </header>

      <nav className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const isActive = tab.end
            ? location.pathname === tab.path
            : location.pathname.startsWith(tab.path);
          return (
            <Link
              key={tab.path}
              to={tab.path}
              end={tab.end}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-emerald-50 hover:border-emerald-200'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <Outlet />
    </div>
  );
}
