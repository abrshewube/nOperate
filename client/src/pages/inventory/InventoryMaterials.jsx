import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchMaterials,
  createMaterial,
  updateMaterial,
  adjustMaterialStock,
} from '../../services/inventoryApi.js';
import { fetchUnits } from '../../services/unitsApi.js';
import { useAuth } from '../../hooks/useAuth.js';

const inputClass =
  'w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none';
const labelClass = 'block text-sm font-medium text-stone-800';
const cardClass =
  'rounded-3xl border-2 border-gray-200/90 bg-white p-5 shadow-[0_18px_45px_-12px_rgba(15,23,42,0.08)] sm:p-6';
const btnPrimary =
  'rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-amber-500/20 hover:from-amber-600 hover:to-amber-700 disabled:opacity-70';

export default function InventoryMaterials() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: '', stockQuantity: '', unitId: '', notes: '' });
  const [adjust, setAdjust] = useState({});

  const unitsQuery = useQuery({
    queryKey: ['units'],
    queryFn: () => fetchUnits(token),
    enabled: Boolean(token),
  });
  const materialsQuery = useQuery({
    queryKey: ['materials'],
    queryFn: () => fetchMaterials(token),
    enabled: Boolean(token),
  });

  const createMutation = useMutation({
    mutationFn: (payload) => createMaterial(token, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['materials'] });
      setForm({ name: '', stockQuantity: '', unitId: '', notes: '' });
    },
  });

  const units = unitsQuery.data ?? [];
  const materials = materialsQuery.data ?? [];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name?.trim()) return;
    const unit = units.find((u) => u._id === form.unitId || u.id === form.unitId);
    createMutation.mutate({
      name: form.name.trim(),
      unit: unit?.symbol ?? unit?.name ?? 'unit',
      stockQuantity: form.stockQuantity === '' ? 0 : Number(form.stockQuantity),
      notes: form.notes?.trim() || undefined,
    });
  };

  const handleAdjust = (id, direction) => {
    const raw = adjust[id];
    const amount = Number(raw);
    if (!Number.isFinite(amount) || amount <= 0) return;
    const delta = direction === 'in' ? amount : -amount;
    adjustMaterialStock(token, id, delta).then(() => {
      setAdjust((prev) => ({ ...prev, [id]: '' }));
      queryClient.invalidateQueries({ queryKey: ['materials'] });
    });
  };

  return (
    <div className="space-y-8 pb-12">
      <div className={cardClass}>
        <h2 className="text-lg font-semibold text-stone-900">Material stock</h2>
        <p className="mt-1 text-sm text-stone-600">
          Raw ingredients and supplies — not finished dishes.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 max-w-md">
          <div className="space-y-1.5">
            <label className={labelClass}>Name</label>
            <input
              name="name"
              type="text"
              className={inputClass}
              placeholder="e.g. Chicken, Onions"
              value={form.name}
              onChange={handleChange}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className={labelClass}>Unit</label>
              <select
                name="unitId"
                className={inputClass}
                value={form.unitId}
                onChange={handleChange}
              >
                <option value="">Select unit</option>
                {units.map((u) => (
                  <option key={u._id || u.id} value={u._id || u.id}>
                    {u.symbol || u.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className={labelClass}>Initial quantity</label>
              <input
                name="stockQuantity"
                type="number"
                min="0"
                className={inputClass}
                placeholder="0"
                value={form.stockQuantity}
                onChange={handleChange}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className={labelClass}>Notes (optional)</label>
            <input
              name="notes"
              type="text"
              className={inputClass}
              placeholder="Optional"
              value={form.notes}
              onChange={handleChange}
            />
          </div>
          <button type="submit" disabled={createMutation.isPending} className={btnPrimary}>
            {createMutation.isPending ? 'Adding…' : 'Add material'}
          </button>
        </form>
      </div>

      <div className={cardClass}>
        <h3 className="text-base font-semibold text-stone-900">Current materials</h3>
        {materialsQuery.isLoading && <p className="mt-3 text-sm text-stone-500">Loading…</p>}
        {materialsQuery.isError && (
          <p className="mt-3 text-sm text-red-600">Could not load materials.</p>
        )}
        {!materialsQuery.isLoading && !materialsQuery.isError && (
          <div className="mt-4 overflow-x-auto rounded-xl border border-stone-100">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/90">
                  <th className="py-3 px-3 text-left text-xs font-medium uppercase tracking-wide text-stone-500">
                    Material
                  </th>
                  <th className="py-3 px-3 text-left text-xs font-medium uppercase tracking-wide text-stone-500">
                    Unit
                  </th>
                  <th className="py-3 px-3 text-right text-xs font-medium uppercase tracking-wide text-stone-500">
                    Stock
                  </th>
                  <th className="py-3 px-3 text-right text-xs font-medium uppercase tracking-wide text-stone-500">
                    Adjust
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {materials.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-stone-500">
                      No materials yet. Add one above.
                    </td>
                  </tr>
                ) : (
                  materials.map((m) => (
                    <tr key={m._id || m.id} className="bg-white hover:bg-stone-50/80">
                      <td className="py-2.5 px-3 font-medium text-stone-900">{m.name}</td>
                      <td className="py-2.5 px-3 text-stone-600">{m.unit || 'unit'}</td>
                      <td className="py-2.5 px-3 text-right">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            (m.stockQuantity ?? 0) === 0
                              ? 'bg-red-100 text-red-700'
                              : (m.stockQuantity ?? 0) < 5
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {m.stockQuantity ?? 0} {m.unit || 'unit'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <input
                            type="number"
                            min="0"
                            className="w-20 rounded-lg border-2 border-gray-200 px-2 py-1 text-xs outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/30"
                            placeholder="+/-"
                            value={adjust[m._id || m.id] ?? ''}
                            onChange={(e) =>
                              setAdjust((prev) => ({
                                ...prev,
                                [m._id || m.id]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            onClick={() => handleAdjust(m._id || m.id, 'in')}
                            className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                          >
                            In
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjust(m._id || m.id, 'out')}
                            className="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                          >
                            Out
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
