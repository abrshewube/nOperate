import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchDishes,
  createDish,
  adjustDishStockApi,
} from '../../services/dishesApi.js';
import { useAuth } from '../../hooks/useAuth.js';

const inputClass =
  'w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none';
const labelClass = 'block text-[11px] font-semibold uppercase tracking-wide text-gray-700';

const CHANNELS = [
  { value: 'KITCHEN', label: 'Kitchen' },
  { value: 'BAR', label: 'Bar' },
];

export default function InventoryMenuItems() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: '',
    price: '',
    stockQuantity: '',
    channel: 'KITCHEN',
  });
  const [adjust, setAdjust] = useState({});

  const dishesQuery = useQuery({
    queryKey: ['inventoryDishes'],
    queryFn: () => fetchDishes(token),
    enabled: Boolean(token),
  });

  const createMutation = useMutation({
    mutationFn: (payload) => createDish(token, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventoryDishes'] });
      setForm({
        name: '',
        price: '',
        stockQuantity: '',
        channel: 'KITCHEN',
      });
    },
  });

  const dishes = dishesQuery.data ?? [];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name?.trim() || form.price === '') return;
    createMutation.mutate({
      name: form.name.trim(),
      price: Number(form.price),
      channel: form.channel,
      stockQuantity: form.stockQuantity === '' ? 0 : Number(form.stockQuantity),
    });
  };

  const handleAdjust = (id, direction) => {
    const raw = adjust[id];
    const amount = Number(raw);
    if (!Number.isFinite(amount) || amount <= 0) return;
    const delta = direction === 'in' ? amount : -amount;
    adjustDishStockApi(token, id, delta).then(() => {
      setAdjust((prev) => ({ ...prev, [id]: '' }));
      queryClient.invalidateQueries({ queryKey: ['inventoryDishes'] });
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-gray-200 bg-white/95 p-5 sm:p-6 shadow-lg shadow-gray-200/50">
        <h2 className="text-lg font-bold text-gray-900">Menu items (dishes & drinks)</h2>
        <p className="mt-1 text-sm text-gray-600">
          Items sold to guests: doro wot, drinks, etc. Set name, price and channel.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 max-w-xl">
          <div className="space-y-1.5">
            <label className={labelClass}>Name</label>
            <input
              name="name"
              type="text"
              className={inputClass}
              placeholder="e.g. Doro Wot, Coca Cola"
              value={form.name}
              onChange={handleChange}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className={labelClass}>Price</label>
              <input
                name="price"
                type="number"
                min="0"
                step="0.01"
                className={inputClass}
                placeholder="0.00"
                value={form.price}
                onChange={handleChange}
              />
            </div>
            <div className="space-y-1.5">
              <label className={labelClass}>Channel</label>
              <select
                name="channel"
                className={inputClass}
                value={form.channel}
                onChange={handleChange}
              >
                {CHANNELS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className={labelClass}>Stock quantity (optional)</label>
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
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 hover:from-emerald-600 hover:to-teal-700 disabled:opacity-70"
          >
            {createMutation.isPending ? 'Adding…' : 'Add menu item'}
          </button>
        </form>
      </div>

      <div className="rounded-3xl border border-gray-200 bg-white/95 p-5 sm:p-6 shadow-lg shadow-gray-200/50">
        <h3 className="text-base font-bold text-gray-900">Current menu items</h3>
        {dishesQuery.isLoading && <p className="mt-3 text-sm text-gray-500">Loading…</p>}
        {!dishesQuery.isLoading && (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/80">
                  <th className="py-2.5 px-3 text-[11px] font-semibold uppercase text-gray-600 text-left">
                    Item
                  </th>
                  <th className="py-2.5 px-3 text-[11px] font-semibold uppercase text-gray-600 text-left">
                    Channel
                  </th>
                  <th className="py-2.5 px-3 text-[11px] font-semibold uppercase text-gray-600 text-right">
                    Price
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
                {dishes.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-500">
                      No menu items yet.
                    </td>
                  </tr>
                ) : (
                  dishes.map((d) => (
                    <tr key={d._id || d.id} className="hover:bg-gray-50/50">
                      <td className="py-2.5 px-3 font-medium text-gray-900">{d.name}</td>
                      <td className="py-2.5 px-3 text-gray-600">{d.channel ?? 'KITCHEN'}</td>
                      <td className="py-2.5 px-3 text-right font-semibold">{d.price}</td>
                      <td className="py-2.5 px-3 text-right">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            (d.stockQuantity ?? 0) === 0
                              ? 'bg-red-100 text-red-700'
                              : (d.stockQuantity ?? 0) < 5
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {d.stockQuantity ?? 0} {d.unit || 'unit'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <input
                            type="number"
                            min="0"
                            className="w-20 rounded-lg border border-gray-300 px-2 py-1 text-xs"
                            placeholder="+/-"
                            value={adjust[d._id || d.id] ?? ''}
                            onChange={(e) =>
                              setAdjust((prev) => ({
                                ...prev,
                                [d._id || d.id]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            onClick={() => handleAdjust(d._id || d.id, 'in')}
                            className="rounded-lg bg-emerald-500 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-600"
                          >
                            In
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjust(d._id || d.id, 'out')}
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
