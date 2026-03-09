import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import {
  createOrder,
  fetchWaiterActiveOrders,
  updateOrderStatus,
} from '../../services/ordersApi.js';
import { fetchDishes } from '../../services/dishesApi.js';
import { ORDER_CHANNEL } from '../../constants/orderChannel.js';

function WaiterOrdersPage() {
  const { token, restaurant } = useAuth();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    tableNumber: '',
    guestName: '',
    dishId: '',
    quantity: 1,
    channel: ORDER_CHANNEL.KITCHEN,
    notes: '',
  });
  const [error, setError] = useState(null);

  const dishesQuery = useQuery({
    queryKey: ['dishes'],
    queryFn: () => fetchDishes(token),
    enabled: Boolean(token),
  });

  const ordersQuery = useQuery({
    queryKey: ['waiterActiveOrders'],
    queryFn: () => fetchWaiterActiveOrders(token),
    enabled: Boolean(token),
    refetchInterval: 5000,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => createOrder(token, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['waiterActiveOrders'] });
      setForm({
        tableNumber: '',
        guestName: '',
        dishId: '',
        quantity: 1,
        channel: ORDER_CHANNEL.KITCHEN,
        notes: '',
      });
    },
    onError: (mutationError) => {
      const message =
        mutationError?.response?.data?.message ||
        'Unable to submit order. Please try again.';
      setError(message);
    },
  });

  const serveMutation = useMutation({
    mutationFn: (orderId) =>
      updateOrderStatus(token, orderId, 'SERVED'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['waiterActiveOrders'] });
    },
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.tableNumber || !form.dishId) {
      setError('Table and dish/drink are required.');
      return;
    }
    createMutation.mutate(form);
  };

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-emerald-400">
          Waiter Orders
        </p>
        <h1 className="text-2xl font-semibold text-zinc-50">
          {restaurant?.name} — Order Management
        </h1>
        <p className="text-xs text-zinc-400">
          Create and track guest orders. Kitchen and bar views are updated as
          you submit.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-[1.4fr,1.8fr]">
        <section className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4 text-xs">
          <h2 className="mb-3 text-sm font-semibold text-zinc-50">
            Submit new order
          </h2>

          <form className="space-y-3" onSubmit={handleSubmit}>
            <div className="space-y-1.5">
              <label className="block text-zinc-300">Table number</label>
              <input
                name="tableNumber"
                type="text"
                className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-emerald-500/0 transition focus:ring-2 focus:ring-emerald-500/70"
                placeholder="e.g. 5"
                value={form.tableNumber}
                onChange={handleChange}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-zinc-300">Guest name (optional)</label>
              <input
                name="guestName"
                type="text"
                className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-emerald-500/0 transition focus:ring-2 focus:ring-emerald-500/70"
                value={form.guestName}
                onChange={handleChange}
              />
            </div>

            <div className="grid gap-3 md:grid-cols-[1.6fr,0.8fr]">
              <div className="space-y-1.5">
                <label className="block text-zinc-300">Dish / drink</label>
                <select
                  name="dishId"
                  className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-emerald-500/0 transition focus:ring-2 focus:ring-emerald-500/70"
                  value={form.dishId}
                  onChange={handleChange}
                >
                  <option value="">
                    {dishesQuery.isLoading
                      ? 'Loading menu...'
                      : 'Select dish / drink'}
                  </option>
                  {(dishesQuery.data || []).map((dish) => (
                    <option key={dish._id || dish.id} value={dish._id || dish.id}>
                      {dish.name} — {dish.price} ETB
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-zinc-300">Quantity</label>
                <input
                  name="quantity"
                  type="number"
                  min="1"
                  className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-emerald-500/0 transition focus:ring-2 focus:ring-emerald-500/70"
                  value={form.quantity}
                  onChange={handleChange}
                />
              </div>
            </div>

            {form.dishId && (
              <SelectedDishPreview
                dishes={dishesQuery.data || []}
                dishId={form.dishId}
                quantity={form.quantity}
              />
            )}

            <div className="space-y-1.5">
              <label className="block text-zinc-300">Send to</label>
              <select
                name="channel"
                className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-emerald-500/0 transition focus:ring-2 focus:ring-emerald-500/70"
                value={form.channel}
                onChange={handleChange}
              >
                <option value={ORDER_CHANNEL.KITCHEN}>Kitchen (food)</option>
                <option value={ORDER_CHANNEL.BAR}>Bar (drinks)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-zinc-300">Notes</label>
              <textarea
                name="notes"
                rows={2}
                className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-emerald-500/0 transition focus:ring-2 focus:ring-emerald-500/70"
                value={form.notes}
                onChange={handleChange}
                placeholder="e.g. No onions, extra spicy."
              />
            </div>

            {error && (
              <p className="text-[11px] text-rose-400" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={createMutation.isPending}
              className="w-full rounded-xl bg-emerald-500 px-3 py-1.5 text-[11px] font-semibold text-stone-950 shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {createMutation.isPending ? 'Submitting...' : 'Submit order'}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4 text-xs">
          <header className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-zinc-50">
                Active orders
              </h2>
              <p className="text-[11px] text-zinc-400">
                Orders not yet marked as served.
              </p>
            </div>
            {ordersQuery.isFetching && (
              <span className="text-[10px] text-zinc-400">Refreshing…</span>
            )}
          </header>

          {ordersQuery.isLoading && (
            <p className="text-zinc-300">Loading orders...</p>
          )}
          {ordersQuery.isError && (
            <p className="text-rose-300">
              Could not load orders. Please try again.
            </p>
          )}

          <div className="space-y-2">
            {(ordersQuery.data || []).map((order) => (
              <article
                key={order._id || order.id}
                className="flex items-center justify-between rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-2"
              >
                <div>
                  <p className="text-xs font-medium text-zinc-100">
                    Table {order.tableNumber} — {order.itemName}
                    {order.quantity ? ` × ${order.quantity}` : ''}
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    {order.channel === ORDER_CHANNEL.BAR ? 'Bar' : 'Kitchen'}
                    {order.guestName ? ` • ${order.guestName}` : ''}
                    {order.totalPrice
                      ? ` • ${order.totalPrice} ETB`
                      : ''}
                  </p>
                </div>
                <div className="text-right text-[11px]">
                  <p
                    className={`mb-1 inline-flex rounded-full px-2 py-0.5 ${
                      order.status === 'READY'
                        ? 'bg-emerald-500/10 text-emerald-300'
                        : order.status === 'IN_PROGRESS'
                          ? 'bg-amber-500/10 text-amber-300'
                          : 'bg-zinc-700/40 text-zinc-200'
                    }`}
                  >
                    {order.status}
                  </p>
                  <button
                    type="button"
                    disabled={
                      serveMutation.isPending || order.status !== 'READY'
                    }
                    onClick={() =>
                      serveMutation.mutate(order._id || order.id)
                    }
                    className="rounded-full border border-emerald-500/60 px-3 py-1 text-[10px] font-medium text-emerald-300 hover:bg-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Mark served
                  </button>
                </div>
              </article>
            ))}

            {(ordersQuery.data || []).length === 0 &&
              !ordersQuery.isLoading && (
                <p className="py-4 text-center text-[11px] text-zinc-400">
                  No active orders. New orders will appear here.
                </p>
              )}
          </div>
        </section>
      </div>
    </section>
  );
}

function SelectedDishPreview({ dishes, dishId, quantity }) {
  const dish = dishes.find((d) => (d._id || d.id) === dishId);
  if (!dish) return null;
  const qty = Number.isFinite(Number(quantity))
    ? Math.max(1, Number(quantity))
    : 1;
  const total = dish.price * qty;

  return (
    <div className="rounded-xl border border-emerald-600/40 bg-stone-900/80 px-3 py-2 text-[11px] text-zinc-200">
      <p>
        {dish.name} — {dish.price} ETB × {qty} ={' '}
        <span className="font-semibold text-emerald-300">{total} ETB</span>
      </p>
    </div>
  );
}

export default WaiterOrdersPage;


