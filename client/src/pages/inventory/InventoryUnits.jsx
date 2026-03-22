import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchUnits, createUnit } from '../../services/unitsApi.js';
import { useAuth } from '../../hooks/useAuth.js';

const inputClass =
  'w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none';
const labelClass = 'block text-[11px] font-semibold uppercase tracking-wide text-gray-700';

export default function InventoryUnits() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [error, setError] = useState(null);

  const unitsQuery = useQuery({
    queryKey: ['units'],
    queryFn: () => fetchUnits(token),
    enabled: Boolean(token),
  });

  const createMutation = useMutation({
    mutationFn: (payload) => createUnit(token, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['units'] });
      setName('');
      setSymbol('');
      setError(null);
    },
    onError: (err) => {
      setError(err?.response?.data?.message ?? 'Could not create unit.');
    },
  });

  const units = unitsQuery.data ?? [];

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);
    if (!name?.trim()) {
      setError('Name is required.');
      return;
    }
    createMutation.mutate({
      name: name.trim(),
      symbol: symbol?.trim() || name.trim(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-gray-200 bg-white/95 p-5 sm:p-6 shadow-lg shadow-gray-200/50">
        <h2 className="text-lg font-bold text-gray-900">Units</h2>
        <p className="mt-1 text-sm text-gray-600">
          Create and manage units (kg, litre, bottle, pack, etc.). When adding menu items or materials, you select from this list.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 max-w-md">
          <div className="space-y-1.5">
            <label className={labelClass}>Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
              placeholder="e.g. Kilogram"
            />
          </div>
          <div className="space-y-1.5">
            <label className={labelClass}>Symbol (optional)</label>
            <input
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className={inputClass}
              placeholder="e.g. kg"
            />
          </div>
          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 hover:from-emerald-600 hover:to-teal-700 disabled:opacity-70"
          >
            {createMutation.isPending ? 'Adding…' : 'Add unit'}
          </button>
        </form>
      </div>

      <div className="rounded-3xl border border-gray-200 bg-white/95 p-5 sm:p-6 shadow-lg shadow-gray-200/50">
        <h3 className="text-base font-bold text-gray-900">Saved units</h3>
        {unitsQuery.isLoading && <p className="mt-3 text-sm text-gray-500">Loading…</p>}
        {!unitsQuery.isLoading && (
          <div className="mt-4 flex flex-wrap gap-3">
            {units.length === 0 ? (
              <p className="text-sm text-gray-500">No units yet. Add one above.</p>
            ) : (
              units.map((u) => (
                <div
                  key={u._id || u.id}
                  className="rounded-xl border border-gray-200 bg-gray-50/80 px-4 py-3 font-medium text-gray-900"
                >
                  {u.symbol || u.name}
                  {u.symbol && u.name !== u.symbol && (
                    <span className="text-gray-500 ml-1">({u.name})</span>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
