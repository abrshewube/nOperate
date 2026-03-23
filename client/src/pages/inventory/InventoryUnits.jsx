import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchUnits, createUnit } from '../../services/unitsApi.js';
import { useAuth } from '../../hooks/useAuth.js';

const inputClass =
  'w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none';
const labelClass = 'block text-sm font-medium text-stone-800';
const cardClass =
  'rounded-3xl border-2 border-gray-200/90 bg-white p-5 shadow-[0_18px_45px_-12px_rgba(15,23,42,0.08)] sm:p-6';
const btnPrimary =
  'rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-amber-500/20 hover:from-amber-600 hover:to-amber-700 disabled:opacity-70';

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
    <div className="space-y-8 pb-12">
      <div className={cardClass}>
        <h2 className="text-lg font-semibold text-stone-900">Units</h2>
        <p className="mt-1 text-sm text-stone-600">
          Units used for menu items and materials (kg, litre, bottle, etc.).
        </p>

        <form onSubmit={handleSubmit} className="mt-5 max-w-md space-y-4">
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
          <button type="submit" disabled={createMutation.isPending} className={btnPrimary}>
            {createMutation.isPending ? 'Adding…' : 'Add unit'}
          </button>
        </form>
      </div>

      <div className={cardClass}>
        <h3 className="text-base font-semibold text-stone-900">Saved units</h3>
        {unitsQuery.isLoading && <p className="mt-3 text-sm text-stone-500">Loading…</p>}
        {!unitsQuery.isLoading && (
          <div className="mt-4 flex flex-wrap gap-3">
            {units.length === 0 ? (
              <p className="text-sm text-stone-500">No units yet. Add one above.</p>
            ) : (
              units.map((u) => (
                <div
                  key={u._id || u.id}
                  className="rounded-xl border-2 border-gray-200/90 bg-stone-50/80 px-4 py-3 font-medium text-stone-900"
                >
                  {u.symbol || u.name}
                  {u.symbol && u.name !== u.symbol && (
                    <span className="ml-1 text-stone-500">({u.name})</span>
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
