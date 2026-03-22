import { useState, useRef, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import {
  createOrder,
  fetchWaiterActiveOrders,
  updateOrderStatus,
} from '../../services/ordersApi.js';
import { fetchDishes } from '../../services/dishesApi.js';
import { ORDER_CHANNEL } from '../../constants/orderChannel.js';

const ORDERS_PER_PAGE = 8;

function WaiterOrdersPage() {
  const { token, restaurant } = useAuth();
  const queryClient = useQueryClient();
  const audioRef = useRef(null);
  const previousReadyCountRef = useRef(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({
    tableNumber: '',
    guestName: '',
    dishId: '',
    quantity: 1,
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

  useEffect(() => {
    if (!ordersQuery.data || ordersQuery.isLoading) return;
    const orders = ordersQuery.data || [];
    const readyCount = orders.filter((o) => o.status === 'READY').length;
    if (readyCount > previousReadyCountRef.current) {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
    }
    previousReadyCountRef.current = readyCount;
  }, [ordersQuery.data, ordersQuery.isLoading]);

  const createMutation = useMutation({
    mutationFn: (payload) => createOrder(token, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['waiterActiveOrders'] });
      setForm({
        tableNumber: '',
        guestName: '',
        dishId: '',
        quantity: 1,
        notes: '',
      });
      setError(null);
      setModalOpen(false);
    },
    onError: (mutationError) => {
      const message =
        mutationError?.response?.data?.message ||
        'Unable to submit order. Please try again.';
      setError(message);
    },
  });

  const serveMutation = useMutation({
    mutationFn: (orderId) => updateOrderStatus(token, orderId, 'SERVED'),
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
    const dishes = dishesQuery.data ?? [];
    const selectedDish = dishes.find((d) => (d._id || d.id) === form.dishId);
    const channel = selectedDish?.channel === 'BAR' ? ORDER_CHANNEL.BAR : ORDER_CHANNEL.KITCHEN;
    createMutation.mutate({ ...form, channel });
  };

  const orders = ordersQuery.data || [];
  const totalPages = Math.max(1, Math.ceil(orders.length / ORDERS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * ORDERS_PER_PAGE;
  const paginatedOrders = orders.slice(start, start + ORDERS_PER_PAGE);

  return (
    <section className="space-y-5 sm:space-y-6">
      <audio
        ref={audioRef}
        src="/sound/notfication.mp3"
        preload="auto"
        className="hidden"
      />

      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-8 rounded-full bg-amber-500" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gray-500">
              Waiter orders
            </p>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
            {restaurant?.name}
          </h1>
          <p className="text-xs sm:text-sm text-gray-600">
            Active orders — mark served when ready. Kitchen and bar update live.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-amber-500/30 hover:from-amber-600 hover:to-amber-700 hover:shadow-xl transition-all"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New order
        </button>
      </header>

      <section className="rounded-3xl border border-gray-200 bg-white/95 p-4 sm:p-6 shadow-[0_18px_45px_rgba(15,23,42,0.08)] backdrop-blur">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-bold text-gray-900">
            Active orders
          </h2>
          <div className="flex items-center gap-2">
            {ordersQuery.isFetching && (
              <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                Refreshing…
              </span>
            )}
            <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700">
              {orders.length} total
            </span>
          </div>
        </div>

        {ordersQuery.isLoading && (
          <div className="flex items-center justify-center py-16">
            <div className="flex items-center gap-3 text-gray-500">
              <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span className="text-sm">Loading orders…</span>
            </div>
          </div>
        )}

        {ordersQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
            <p className="text-sm font-medium text-red-800">
              Could not load orders. Please try again.
            </p>
          </div>
        )}

        {!ordersQuery.isLoading && !ordersQuery.isError && (
          <>
            <div className="space-y-2">
              {paginatedOrders.map((order) => (
                <article
                  key={order._id || order.id}
                  className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-gray-50/80 px-4 py-3 transition-all hover:border-amber-200 hover:bg-amber-50/40"
                >
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-amber-100 text-sm font-bold text-amber-800">
                    T{order.tableNumber}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 truncate">
                      {order.itemName}
                      {order.quantity > 1 ? ` × ${order.quantity}` : ''}
                    </p>
                    <p className="text-xs text-gray-500">
                      {order.channel === ORDER_CHANNEL.BAR ? 'Bar' : 'Kitchen'}
                      {order.guestName ? ` · ${order.guestName}` : ''}
                      {order.totalPrice ? ` · ${order.totalPrice} ETB` : ''}
                    </p>
                  </div>
                  <span
                    className={`flex-shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                      order.status === 'READY'
                        ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                        : order.status === 'IN_PROGRESS'
                          ? 'bg-amber-100 text-amber-700 border border-amber-200'
                          : 'bg-gray-200 text-gray-600 border border-gray-300'
                    }`}
                  >
                    {order.status}
                  </span>
                  <button
                    type="button"
                    disabled={serveMutation.isPending || order.status !== 'READY'}
                    onClick={() => serveMutation.mutate(order._id || order.id)}
                    className="flex-shrink-0 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Mark served
                  </button>
                </article>
              ))}

              {orders.length === 0 && (
                <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50/80 py-14 text-center">
                  <p className="text-sm text-gray-500">
                    No active orders. Tap “New order” to add one.
                  </p>
                </div>
              )}
            </div>

            {orders.length > ORDERS_PER_PAGE && (
              <div className="mt-5 flex items-center justify-between border-t border-gray-200 pt-4">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="text-sm font-medium text-gray-600">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {modalOpen && (
        <OrderModal
          form={form}
          error={error}
          onChange={handleChange}
          onSubmit={handleSubmit}
          onClose={() => {
            setModalOpen(false);
            setError(null);
          }}
          createMutation={createMutation}
          dishesQuery={dishesQuery}
          setForm={setForm}
          setError={setError}
        />
      )}
    </section>
  );
}

function OrderModal({
  form,
  error,
  onChange,
  onSubmit,
  onClose,
  createMutation,
  dishesQuery,
  setForm,
  setError,
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-gray-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white px-5 py-4">
          <h3 className="text-lg font-bold text-gray-900">New order</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors"
            aria-label="Close"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form className="p-5 space-y-4" onSubmit={onSubmit}>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-700">
                Table
              </label>
              <input
                name="tableNumber"
                type="text"
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all"
                placeholder="e.g. 5"
                value={form.tableNumber}
                onChange={onChange}
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-700">
                Guest (optional)
              </label>
              <input
                name="guestName"
                type="text"
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all"
                placeholder="Name"
                value={form.guestName}
                onChange={onChange}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-700">
              Dish / drink
            </label>
            <SearchableDishDropdown
              dishes={dishesQuery.data || []}
              isLoading={dishesQuery.isLoading}
              value={form.dishId}
              onChange={(dishId) => {
                setForm((prev) => ({ ...prev, dishId }));
                setError(null);
              }}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-700">
              Quantity
            </label>
            <input
              name="quantity"
              type="number"
              min="1"
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all"
              value={form.quantity}
              onChange={onChange}
            />
          </div>

          {form.dishId && (
            <SelectedDishPreview
              dishes={dishesQuery.data || []}
              dishId={form.dishId}
              quantity={form.quantity}
            />
          )}

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-700">
              Notes
            </label>
            <textarea
              name="notes"
              rows={2}
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none resize-none transition-all"
              placeholder="e.g. No onions, extra spicy"
              value={form.notes}
              onChange={onChange}
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
              <p className="text-xs font-medium text-red-800" role="alert">{error}</p>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-gray-300 bg-white py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="flex-1 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 py-3 text-sm font-bold text-white shadow-lg shadow-amber-500/30 hover:from-amber-600 hover:to-amber-700 disabled:opacity-70 disabled:cursor-not-allowed transition-all"
            >
              {createMutation.isPending ? 'Submitting…' : 'Submit order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SearchableDishDropdown({ dishes, isLoading, value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLetter, setSelectedLetter] = useState(null);
  const dropdownRef = useRef(null);

  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm('');
        setSelectedLetter(null);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const filteredDishes = dishes.filter((dish) => {
    const name = (dish.name || '').toUpperCase();
    const search = searchTerm.toUpperCase();
    const matchesSearch = !searchTerm || name.includes(search);
    const matchesLetter = !selectedLetter || name.startsWith(selectedLetter);
    return matchesSearch && matchesLetter;
  });

  const selectedDish = dishes.find((d) => (d._id || d.id) === value);

  const handleSelect = (dishId) => {
    onChange(dishId);
    setIsOpen(false);
    setSearchTerm('');
    setSelectedLetter(null);
  };

  const handleLetterClick = (letter) => {
    if (selectedLetter === letter) setSelectedLetter(null);
    else {
      setSelectedLetter(letter);
      setSearchTerm('');
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all text-left flex items-center justify-between"
      >
        <span className={!value ? 'text-gray-400' : ''}>
          {isLoading
            ? 'Loading menu…'
            : selectedDish
              ? `${selectedDish.name} — ${selectedDish.price} ETB`
              : 'Select dish / drink'}
        </span>
        <svg
          className={`h-5 w-5 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1.5 w-full rounded-2xl border border-gray-200 bg-white shadow-2xl max-h-80 overflow-hidden flex flex-col">
          <div className="p-2.5 border-b border-gray-100">
            <div className="relative">
              <input
                type="text"
                placeholder="Search…"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setSelectedLetter(null);
                }}
                className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 pl-9 text-sm text-gray-900 placeholder:text-gray-400 focus:border-amber-400 focus:bg-white outline-none"
                autoFocus
              />
              <svg
                className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
          <div className="p-2 border-b border-gray-100 bg-gray-50/80">
            <div className="flex flex-wrap gap-1">
              {letters.map((letter) => {
                const hasDishes = dishes.some((d) =>
                  (d.name || '').toUpperCase().startsWith(letter)
                );
                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => handleLetterClick(letter)}
                    disabled={!hasDishes}
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-md transition-all ${
                      selectedLetter === letter
                        ? 'bg-amber-500 text-white'
                        : hasDishes
                          ? 'bg-white text-gray-600 border border-gray-200 hover:bg-amber-50 hover:border-amber-300'
                          : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    {letter}
                  </button>
                );
              })}
              {selectedLetter && (
                <button
                  type="button"
                  onClick={() => setSelectedLetter(null)}
                  className="px-2 py-0.5 text-[11px] font-bold rounded-md bg-red-100 text-red-700 hover:bg-red-200"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <div className="overflow-y-auto max-h-48 p-1">
            {filteredDishes.length === 0 ? (
              <div className="p-3 text-center text-xs text-gray-500">No dishes found</div>
            ) : (
              filteredDishes.map((dish) => (
                <button
                  key={dish._id || dish.id}
                  type="button"
                  onClick={() => handleSelect(dish._id || dish.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-all ${
                    value === (dish._id || dish.id)
                      ? 'bg-amber-100 text-amber-900 font-semibold border border-amber-300'
                      : 'text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <span className="font-medium">{dish.name}</span>
                  <span className="ml-2 text-gray-600">{dish.price} ETB</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SelectedDishPreview({ dishes, dishId, quantity }) {
  const dish = dishes.find((d) => (d._id || d.id) === dishId);
  if (!dish) return null;
  const qty = Math.max(1, Number(quantity) || 1);
  const total = dish.price * qty;
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5">
      <p className="text-xs font-semibold text-gray-900">
        {dish.name} × {qty} = <span className="text-amber-700">{total} ETB</span>
      </p>
    </div>
  );
}

export default WaiterOrdersPage;
