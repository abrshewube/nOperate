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

function WaiterOrdersPage() {
  const { token, restaurant } = useAuth();
  const queryClient = useQueryClient();
  const audioRef = useRef(null);
  const previousReadyCountRef = useRef(0);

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
      <audio
        ref={audioRef}
        src="/sound/notfication.mp3"
        preload="auto"
        className="hidden"
      />
      <header className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-8 sm:w-10 rounded-full bg-amber-500"></div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-600">
            Waiter Orders
          </p>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
          {restaurant?.name}
        </h1>
        <p className="text-sm sm:text-base text-gray-700">
          Create and track guest orders. Kitchen and bar views are updated as you submit.
        </p>
      </header>

      <div className="flex flex-col lg:grid lg:grid-cols-[1.2fr,1.8fr] gap-4 sm:gap-6">
        <section className="rounded-3xl border-2 border-gray-200 bg-white p-4 sm:p-6 lg:p-8 shadow-lg w-full">
          <h2 className="mb-4 sm:mb-6 text-lg sm:text-xl font-bold text-gray-900">
            Submit New Order
          </h2>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-2.5">
              <label className="block text-sm font-bold text-gray-900 uppercase tracking-wide">
                Table Number
              </label>
              <input
                name="tableNumber"
                type="text"
                className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm"
                placeholder="e.g. 5"
                value={form.tableNumber}
                onChange={handleChange}
              />
            </div>

            <div className="space-y-2.5">
              <label className="block text-sm font-bold text-gray-900 uppercase tracking-wide">
                Guest Name (optional)
              </label>
              <input
                name="guestName"
                type="text"
                className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm"
                placeholder="Guest name"
                value={form.guestName}
                onChange={handleChange}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-[1.6fr,0.8fr]">
              <div className="space-y-2.5">
                <label className="block text-sm font-bold text-gray-900 uppercase tracking-wide">
                  Dish / Drink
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
              <div className="space-y-2.5">
                <label className="block text-sm font-bold text-gray-900 uppercase tracking-wide">
                  Quantity
                </label>
                <input
                  name="quantity"
                  type="number"
                  min="1"
                  className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm"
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

            <div className="space-y-2.5">
              <label className="block text-sm font-bold text-gray-900 uppercase tracking-wide">
                Send To
              </label>
              <select
                name="channel"
                className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm"
                value={form.channel}
                onChange={handleChange}
              >
                <option value={ORDER_CHANNEL.KITCHEN}>Kitchen (food)</option>
                <option value={ORDER_CHANNEL.BAR}>Bar (drinks)</option>
              </select>
            </div>

            <div className="space-y-2.5">
              <label className="block text-sm font-bold text-gray-900 uppercase tracking-wide">
                Notes
              </label>
              <textarea
                name="notes"
                rows={3}
                className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 resize-none shadow-sm"
                value={form.notes}
                onChange={handleChange}
                placeholder="e.g. No onions, extra spicy."
              />
            </div>

            {error && (
              <div className="rounded-xl border-2 border-red-200 bg-red-50 px-5 py-4">
                <p className="text-sm font-semibold text-red-800" role="alert">
                  {error}
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={createMutation.isPending}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-8 py-5 text-base font-bold text-white shadow-lg transition-all duration-200 hover:from-amber-600 hover:to-amber-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
            >
              {createMutation.isPending ? 'Submitting...' : 'Submit Order'}
            </button>
          </form>
        </section>

        <section className="rounded-3xl border-2 border-gray-200 bg-white p-4 sm:p-6 lg:p-8 shadow-lg w-full">
          <header className="mb-4 sm:mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                Active Orders
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-gray-600">
                Orders not yet marked as served.
              </p>
            </div>
            {ordersQuery.isFetching && (
              <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
                Refreshing…
              </span>
            )}
          </header>

          {ordersQuery.isLoading && (
            <div className="flex items-center justify-center py-12">
              <p className="text-gray-600">Loading orders...</p>
            </div>
          )}
          {ordersQuery.isError && (
            <div className="rounded-xl border-2 border-red-200 bg-red-50 p-4">
              <p className="text-sm font-medium text-red-800">
                Could not load orders. Please try again.
              </p>
            </div>
          )}

          <div className="space-y-3">
            {(ordersQuery.data || []).map((order) => (
              <article
                key={order._id || order.id}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border-2 border-gray-200 bg-gray-50 p-4 sm:px-5 sm:py-4 transition-all hover:border-amber-300 hover:bg-amber-50/30 hover:shadow-md"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <p className="text-base sm:text-lg font-bold text-gray-900">
                      Table {order.tableNumber}
                    </p>
                    <div className="h-1 w-1 rounded-full bg-gray-400"></div>
                    <p className="text-base sm:text-lg font-bold text-gray-900 truncate">
                      {order.itemName}
                      {order.quantity ? ` × ${order.quantity}` : ''}
                    </p>
                  </div>
                  <p className="text-xs sm:text-sm text-gray-600 mb-1">
                    {order.channel === ORDER_CHANNEL.BAR ? 'Bar' : 'Kitchen'}
                    {order.guestName ? ` • ${order.guestName}` : ''}
                  </p>
                  {order.totalPrice && (
                    <p className="text-xs text-gray-500">
                      {order.totalPrice} ETB
                    </p>
                  )}
                </div>
                <div className="flex flex-row sm:flex-col items-center sm:items-end gap-2 flex-shrink-0">
                  <span
                    className={`rounded-full px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs font-bold whitespace-nowrap ${
                      order.status === 'READY'
                        ? 'bg-green-100 text-green-700 border border-green-200'
                        : order.status === 'IN_PROGRESS'
                          ? 'bg-amber-100 text-amber-700 border border-amber-200'
                          : 'bg-gray-200 text-gray-700 border border-gray-300'
                    }`}
                  >
                    {order.status}
                  </span>
                  <button
                    type="button"
                    disabled={
                      serveMutation.isPending || order.status !== 'READY'
                    }
                    onClick={() =>
                      serveMutation.mutate(order._id || order.id)
                    }
                    className="rounded-xl bg-amber-500 px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-md transition-all hover:bg-amber-600 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                  >
                    Mark Served
                  </button>
                </div>
              </article>
            ))}

            {(ordersQuery.data || []).length === 0 &&
              !ordersQuery.isLoading && (
                <div className="rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-12 text-center">
                  <p className="text-sm text-gray-500">
                    No active orders. New orders will appear here.
                  </p>
                </div>
              )}
          </div>
        </section>
      </div>
    </section>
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
    if (selectedLetter === letter) {
      setSelectedLetter(null);
    } else {
      setSelectedLetter(letter);
      setSearchTerm('');
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm text-left flex items-center justify-between"
      >
        <span className={!value ? 'text-gray-400' : ''}>
          {isLoading
            ? 'Loading menu...'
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
        <div className="absolute z-50 mt-2 w-full rounded-xl border-2 border-gray-200 bg-white shadow-2xl max-h-96 overflow-hidden flex flex-col">
          {/* Search Input */}
          <div className="p-3 border-b border-gray-200">
            <div className="relative">
              <input
                type="text"
                placeholder="Search dishes..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setSelectedLetter(null);
                }}
                className="w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-2.5 pl-10 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                autoFocus
              />
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          {/* A-Z Filter Buttons */}
          <div className="p-3 border-b border-gray-200 bg-gray-50">
            <div className="flex flex-wrap gap-1.5">
              {letters.map((letter) => {
                const hasDishes = dishes.some((dish) =>
                  (dish.name || '').toUpperCase().startsWith(letter)
                );
                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => handleLetterClick(letter)}
                    disabled={!hasDishes}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                      selectedLetter === letter
                        ? 'bg-amber-500 text-white shadow-md'
                        : hasDishes
                          ? 'bg-white text-gray-700 border border-gray-300 hover:bg-amber-50 hover:border-amber-300'
                          : 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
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
                  className="px-2.5 py-1 text-xs font-bold rounded-lg bg-red-100 text-red-700 border border-red-300 hover:bg-red-200"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Dish List */}
          <div className="overflow-y-auto max-h-64">
            {filteredDishes.length === 0 ? (
              <div className="p-4 text-center text-sm text-gray-500">
                No dishes found
              </div>
            ) : (
              <div className="p-1">
                {filteredDishes.map((dish) => (
                  <button
                    key={dish._id || dish.id}
                    type="button"
                    onClick={() => handleSelect(dish._id || dish.id)}
                    className={`w-full text-left px-4 py-3 rounded-lg transition-all ${
                      value === (dish._id || dish.id)
                        ? 'bg-amber-100 text-amber-900 border-2 border-amber-300'
                        : 'hover:bg-gray-50 text-gray-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">{dish.name}</span>
                      <span className="text-sm font-bold text-gray-700">
                        {dish.price} ETB
                      </span>
                    </div>
                  </button>
                ))}
              </div>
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
  const qty = Number.isFinite(Number(quantity))
    ? Math.max(1, Number(quantity))
    : 1;
  const total = dish.price * qty;

  return (
    <div className="rounded-xl border-2 border-amber-200 bg-amber-50 px-5 py-4">
      <p className="text-sm font-semibold text-gray-900">
        {dish.name} — {dish.price} ETB × {qty} ={' '}
        <span className="text-amber-700">{total} ETB</span>
      </p>
    </div>
  );
}

export default WaiterOrdersPage;


