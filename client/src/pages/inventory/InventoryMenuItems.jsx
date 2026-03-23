import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchDishes,
  createDish,
  adjustDishStockApi,
} from '../../services/dishesApi.js';
import { useAuth } from '../../hooks/useAuth.js';

const inputClass =
  'w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none';
const labelClass = 'block text-sm font-medium text-stone-800';
const cardClass =
  'rounded-3xl border-2 border-gray-200/90 bg-white p-5 shadow-[0_18px_45px_-12px_rgba(15,23,42,0.08)] sm:p-6';
const btnPrimary =
  'rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-amber-500/20 hover:from-amber-600 hover:to-amber-700 disabled:opacity-70';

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
    <div className="space-y-8 pb-12">
      <div className={cardClass}>
        <h2 className="text-lg font-semibold text-stone-900">Menu items (dishes &amp; drinks)</h2>
        <p className="mt-1 text-sm text-stone-600">
          Items sold to guests: set name, price, channel, and optional stock.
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
          <button type="submit" disabled={createMutation.isPending} className={btnPrimary}>
            {createMutation.isPending ? 'Adding…' : 'Add menu item'}
          </button>
        </form>
      </div>

      <div className={cardClass}>
        <h3 className="text-base font-semibold text-stone-900">Current menu items</h3>
        {dishesQuery.isLoading && <p className="mt-3 text-sm text-stone-500">Loading…</p>}
        {!dishesQuery.isLoading && (
          <div className="mt-4 overflow-x-auto rounded-xl border border-stone-100">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/90">
                  <th className="py-3 px-3 text-left text-xs font-medium uppercase tracking-wide text-stone-500">
                    Item
                  </th>
                  <th className="py-3 px-3 text-left text-xs font-medium uppercase tracking-wide text-stone-500">
                    Channel
                  </th>
                  <th className="py-3 px-3 text-right text-xs font-medium uppercase tracking-wide text-stone-500">
                    Price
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
                {dishes.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-stone-500">
                      No menu items yet.
                    </td>
                  </tr>
                ) : (
                  dishes.map((d) => (
                    <tr key={d._id || d.id} className="bg-white hover:bg-stone-50/80">
                      <td className="py-2.5 px-3 font-medium text-stone-900">{d.name}</td>
                      <td className="py-2.5 px-3 text-stone-600">{d.channel ?? 'KITCHEN'}</td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">{d.price}</td>
                      <td className="py-2.5 px-3 text-right">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            (d.stockQuantity ?? 0) === 0
                              ? 'bg-red-100 text-red-700'
                              : (d.stockQuantity ?? 0) < 5
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {d.stockQuantity ?? 0} {d.unit || 'unit'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <input
                            type="number"
                            min="0"
                            className="w-20 rounded-lg border-2 border-gray-200 px-2 py-1 text-xs outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/30"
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
                            className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                          >
                            In
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjust(d._id || d.id, 'out')}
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
