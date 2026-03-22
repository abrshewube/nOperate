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
  'w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none';
const labelClass = 'block text-[11px] font-semibold uppercase tracking-wide text-gray-700';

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
    <div className="space-y-6">
      <div className="rounded-3xl border border-gray-200 bg-white/95 p-5 sm:p-6 shadow-lg shadow-gray-200/50">
        <h2 className="text-lg font-bold text-gray-900">Material stock</h2>
        <p className="mt-1 text-sm text-gray-600">
          Raw materials and ingredients (e.g. chicken, spices). Not finished dishes like doro wot.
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
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 hover:from-emerald-600 hover:to-teal-700 disabled:opacity-70"
          >
            {createMutation.isPending ? 'Adding…' : 'Add material'}
          </button>
        </form>
      </div>

      <div className="rounded-3xl border border-gray-200 bg-white/95 p-5 sm:p-6 shadow-lg shadow-gray-200/50">
        <h3 className="text-base font-bold text-gray-900">Current materials</h3>
        {materialsQuery.isLoading && <p className="mt-3 text-sm text-gray-500">Loading…</p>}
        {materialsQuery.isError && (
          <p className="mt-3 text-sm text-red-600">Could not load materials.</p>
        )}
        {!materialsQuery.isLoading && !materialsQuery.isError && (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/80">
                  <th className="py-2.5 px-3 text-[11px] font-semibold uppercase text-gray-600 text-left">
                    Material
                  </th>
                  <th className="py-2.5 px-3 text-[11px] font-semibold uppercase text-gray-600 text-left">
                    Unit
                  </th>
                  <th className="py-2.5 px-3 text-[11px] font-semibold uppercase text-gray-600 text-right">
                    Stock
                  </th>
                  <th className="py-2.5 px-3 text-[11px] font-semibold uppercase text-gray-600 text-right">
                    Adjust
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {materials.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-500">
                      No materials yet. Add one above.
                    </td>
                  </tr>
                ) : (
                  materials.map((m) => (
                    <tr key={m._id || m.id} className="hover:bg-gray-50/50">
                      <td className="py-2.5 px-3 font-medium text-gray-900">{m.name}</td>
                      <td className="py-2.5 px-3 text-gray-600">{m.unit || 'unit'}</td>
                      <td className="py-2.5 px-3 text-right">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            (m.stockQuantity ?? 0) === 0
                              ? 'bg-red-100 text-red-700'
                              : (m.stockQuantity ?? 0) < 5
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {m.stockQuantity ?? 0} {m.unit || 'unit'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <input
                            type="number"
                            min="0"
                            className="w-20 rounded-lg border border-gray-300 px-2 py-1 text-xs"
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
                            className="rounded-lg bg-emerald-500 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-600"
                          >
                            In
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjust(m._id || m.id, 'out')}
                            className="rounded-lg bg-red-500 px-2 py-1 text-[11px] font-bold text-white hover:bg-red-600"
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
