import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import {
  fetchDishes,
  createDish,
  updateDish,
  adjustDishStockApi,
} from '../../services/dishesApi.js';

function InventoryHome() {
  const { user, restaurant, token } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: '',
    price: '',
    stockQuantity: '',
    unit: 'unit',
  });
  const [stockAdjust, setStockAdjust] = useState({}); // per-dish temp amounts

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
        unit: 'unit',
      });
    },
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAdjustChange = (dishId, value) => {
    setStockAdjust((prev) => ({
      ...prev,
      [dishId]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.name || !form.price) {
      return;
    }
    const payload = {
      name: form.name,
      price: Number(form.price),
      stockQuantity:
        form.stockQuantity === '' ? 0 : Number(form.stockQuantity),
      unit: form.unit || 'unit',
    };
    createMutation.mutate(payload);
  };

  const handleAdjustStock = (dishId, direction) => {
    const raw = stockAdjust[dishId];
    const amount = Number(raw);
    if (!Number.isFinite(amount) || amount <= 0) {
      return;
    }
    const delta = direction === 'in' ? amount : -amount;
    adjustDishStockApi(token, dishId, delta).then(() => {
      setStockAdjust((prev) => ({ ...prev, [dishId]: '' }));
      queryClient.invalidateQueries({ queryKey: ['inventoryDishes'] });
    });
  };

  const dishes = dishesQuery.data || [];
  const totalItems = dishes.length;
  const totalStock = dishes.reduce(
    (sum, d) => sum + (d.stockQuantity || 0),
    0,
  );

  return (
    <section className="space-y-4 sm:space-y-6 lg:space-y-8">
      <header className="space-y-1.5 sm:space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-10 rounded-full bg-amber-500"></div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-600">
            Inventory Manager View
          </p>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
          {restaurant?.name} • Inventory
        </h1>
        <p className="text-sm sm:text-base text-gray-700">
          Signed in as{' '}
          <span className="font-semibold text-gray-900">
            {user?.fullName}
          </span>{' '}
          • <span className="text-gray-600">{user?.role?.replace('_', ' ')}</span>
        </p>
      </header>

      {/* Summary section */}
      <section className="rounded-3xl border-2 border-gray-200 bg-white p-5 sm:p-6 shadow-lg">
        <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
          Inventory Summary
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl border-2 border-gray-200 bg-gray-50 px-4 py-3">
            <p className="text-xs font-semibold text-gray-600">
              Tracked Items
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">
              {totalItems}
            </p>
          </div>
          <div className="rounded-xl border-2 border-amber-200 bg-amber-50 px-4 py-3">
            <p className="text-xs font-semibold text-amber-700">
              Total Units in Stock
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">
              {totalStock}
            </p>
          </div>
        </div>
      </section>

      {/* Separate section for adding a new item */}
      <section className="rounded-3xl border-2 border-gray-200 bg-white p-5 sm:p-6 shadow-lg">
        <h2 className="text-lg font-bold text-gray-900 mb-2">
          Add Inventory Item
        </h2>
        <p className="text-xs text-gray-600 mb-3">
          Create a new dish or drink and set its starting stock quantity.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-gray-700">
              Item name
            </label>
            <input
              name="name"
              type="text"
              className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              placeholder="e.g. Coca Cola 500ml"
              value={form.name}
              onChange={handleChange}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-gray-700">
              Price
            </label>
            <input
              name="price"
              type="number"
              min="0"
              step="0.01"
              className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              placeholder="0.00"
              value={form.price}
              onChange={handleChange}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-gray-700">
              Stock quantity
            </label>
            <div className="flex items-center gap-2">
              <input
                name="stockQuantity"
                type="number"
                min="0"
                step="1"
                className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                placeholder="e.g. 24"
                value={form.stockQuantity}
                onChange={handleChange}
              />
              <input
                name="unit"
                type="text"
                className="w-24 rounded-lg border-2 border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                placeholder="unit"
                value={form.unit}
                onChange={handleChange}
              />
            </div>
            <p className="text-[11px] text-gray-500">
              Example units: kg, litre, bottle, plate, pack...
            </p>
          </div>

          <button
            type="submit"
            disabled={createMutation.isPending}
            className="w-full rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {createMutation.isPending ? 'Adding item...' : 'Add item'}
          </button>
        </form>
      </section>

      <section className="rounded-3xl border-2 border-gray-200 bg-white p-4 sm:p-6 lg:p-8 shadow-lg">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">
              Current Inventory
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-gray-600">
              Track kitchen and bar items with their stock levels.
            </p>
          </div>
        </div>

        {dishesQuery.isLoading && (
          <div className="flex items-center justify-center py-8">
            <p className="text-sm text-gray-600">
              Loading inventory items...
            </p>
          </div>
        )}

        {dishesQuery.isError && (
          <div className="rounded-xl border-2 border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">
              Could not load inventory. Please try again later.
            </p>
          </div>
        )}

        {!dishesQuery.isLoading && !dishesQuery.isError && (
          <>
            {dishes.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-10 text-center">
                <p className="text-sm text-gray-500">
                  No inventory items yet. Add your first item using the form
                  above.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-gray-200 bg-gray-50">
                    <tr>
                      <th className="py-2.5 pr-4 font-semibold text-gray-600">
                        Item
                      </th>
                      <th className="py-2.5 px-4 font-semibold text-gray-600">
                        Price
                      </th>
                      <th className="py-2.5 pl-4 text-right font-semibold text-gray-600">
                        Stock
                      </th>
                      <th className="py-2.5 pl-4 text-right font-semibold text-gray-600">
                        Stock In / Out
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {dishes.map((dish) => (
                      <tr key={dish._id || dish.id} className="align-middle">
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-gray-900">
                            {dish.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            ID: {dish._id || dish.id}
                          </p>
                        </td>
                        {/* No channel column for pure inventory */}
                        <td className="py-3 px-4">
                          <span className="text-sm font-semibold text-gray-900">
                            {dish.price}
                          </span>
                        </td>
                        <td className="py-3 pl-4 text-right">
                          <span
                            className={`inline-flex items-center justify-end rounded-full px-3 py-1 text-xs font-semibold ${
                              (dish.stockQuantity || 0) === 0
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : (dish.stockQuantity || 0) < 5
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-green-50 text-green-700 border border-green-200'
                            }`}
                          >
                            {dish.stockQuantity ?? 0}{' '}
                            {dish.unit || 'unit'}
                          </span>
                        </td>
                        <td className="py-3 pl-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <input
                              type="number"
                              min="0"
                              step="1"
                              className="w-20 rounded-lg border-2 border-gray-300 bg-white px-2 py-1 text-xs font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                              placeholder="+/-"
                              value={stockAdjust[dish._id || dish.id] || ''}
                              onChange={(e) =>
                                handleAdjustChange(
                                  dish._id || dish.id,
                                  e.target.value,
                                )
                              }
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleAdjustStock(dish._id || dish.id, 'in')
                              }
                              className="rounded-lg bg-green-500 px-2 py-1 text-[11px] font-bold text-white shadow-sm hover:bg-green-600"
                            >
                              Stock in
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleAdjustStock(dish._id || dish.id, 'out')
                              }
                              className="rounded-lg bg-red-500 px-2 py-1 text-[11px] font-bold text-white shadow-sm hover:bg-red-600"
                            >
                              Stock out
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </section>
  );
}

export default InventoryHome;


