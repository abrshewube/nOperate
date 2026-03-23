import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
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

function IconPlus({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
  );
}

function IconCart({ className = 'h-6 w-6' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  );
}

function IconFlame({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
    </svg>
  );
}

function IconCup({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
    </svg>
  );
}

function IconBell({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
    </svg>
  );
}

function IconChevronLeft({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
  );
}

function IconChevronRight({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
    </svg>
  );
}

function IconTable({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
    </svg>
  );
}

function IconUser({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  );
}

function IconNotes({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h7" />
    </svg>
  );
}

function IconHash({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 20l4-16m2 16l4-16M9 9h12M5 15h12" />
    </svg>
  );
}

function statusMeta(status) {
  switch (status) {
    case 'READY':
      return { label: 'Ready', sub: 'Serve now', ring: 'ring-emerald-200', bg: 'bg-emerald-50', text: 'text-emerald-800', dot: 'bg-emerald-500' };
    case 'IN_PROGRESS':
      return { label: 'In prep', sub: 'Kitchen / bar', ring: 'ring-amber-200', bg: 'bg-amber-50', text: 'text-amber-900', dot: 'bg-amber-500' };
    case 'PENDING':
    default:
      return { label: 'Queued', sub: 'Waiting', ring: 'ring-slate-200', bg: 'bg-slate-100', text: 'text-slate-700', dot: 'bg-slate-400' };
  }
}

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
  const readyCount = orders.filter((o) => o.status === 'READY').length;
  const prepCount = orders.filter((o) => o.status === 'IN_PROGRESS').length;
  const queuedCount = orders.filter(
    (o) => o.status !== 'READY' && o.status !== 'IN_PROGRESS',
  ).length;

  const totalPages = Math.max(1, Math.ceil(orders.length / ORDERS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * ORDERS_PER_PAGE;
  const paginatedOrders = orders.slice(start, start + ORDERS_PER_PAGE);

  return (
    <div className="mx-auto w-full max-w-4xl xl:max-w-5xl">
      <audio
        ref={audioRef}
        src="/sound/notfication.mp3"
        preload="auto"
        className="hidden"
      />

      <section className="space-y-6 sm:space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/team"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-amber-700"
          >
            <IconChevronLeft className="h-4 w-4" />
            Team home
          </Link>
          {ordersQuery.isFetching && !ordersQuery.isLoading && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-800">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
              </span>
              Updating…
            </span>
          )}
        </div>

        <header className="relative overflow-hidden rounded-3xl border border-amber-200/60 bg-gradient-to-br from-amber-50 via-white to-slate-50 px-5 py-6 shadow-[0_20px_50px_-12px_rgba(180,83,9,0.15)] sm:px-8 sm:py-8">
          <div className="pointer-events-none absolute -right-20 -top-16 h-52 w-52 rounded-full bg-amber-400/10 blur-3xl" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-lg shadow-amber-500/30 ring-4 ring-white">
                <IconCart className="h-7 w-7" />
              </div>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-amber-900 ring-1 ring-amber-200/80">
                  <IconBell className="h-3.5 w-3.5 text-amber-600" />
                  Waiter · floor orders
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {restaurant?.name || 'Orders'}
                </h1>
                <p className="max-w-xl text-sm leading-relaxed text-slate-600">
                  Active orders refresh every few seconds. When a dish is <span className="font-medium text-emerald-700">ready</span>, serve it at the table and mark it here.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-amber-500/25 transition hover:from-amber-600 hover:to-amber-700 hover:shadow-xl sm:w-auto"
            >
              <IconPlus className="h-5 w-5" />
              New order
            </button>
          </div>

          <div className="relative mt-6 grid grid-cols-3 gap-2 sm:gap-3">
            <div className="rounded-2xl border border-slate-200/90 bg-white/90 px-3 py-3 text-center shadow-sm backdrop-blur sm:px-4">
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500 sm:text-[11px]">Total</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 sm:text-2xl">{orders.length}</p>
            </div>
            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 px-3 py-3 text-center shadow-sm backdrop-blur sm:px-4 ring-1 ring-emerald-100">
              <p className="flex items-center justify-center gap-1 text-[10px] font-medium uppercase tracking-wide text-emerald-800 sm:text-[11px]">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Ready
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-emerald-800 sm:text-2xl">{readyCount}</p>
            </div>
            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/80 px-3 py-3 text-center shadow-sm backdrop-blur sm:px-4">
              <p className="text-[10px] font-medium uppercase tracking-wide text-amber-900 sm:text-[11px]">In prep</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-amber-900 sm:text-2xl">{prepCount}</p>
            </div>
          </div>
          {queuedCount > 0 && (
            <p className="mt-3 text-center text-xs text-slate-500 sm:text-left">
              {queuedCount} in queue — kitchen and bar update live.
            </p>
          )}
        </header>

        <section className="rounded-3xl border border-slate-200/90 bg-white/95 p-4 shadow-[0_18px_45px_-12px_rgba(15,23,42,0.1)] backdrop-blur sm:p-6">
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <IconCart className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Active orders</h2>
                <p className="text-sm text-slate-600">Newest activity on this page.</p>
              </div>
            </div>
            <span className="self-start rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 sm:self-center">
              {orders.length} total
            </span>
          </div>

          {ordersQuery.isLoading && (
            <div className="flex flex-col items-center justify-center gap-3 py-16">
              <div className="h-9 w-9 animate-spin rounded-full border-2 border-amber-200 border-t-amber-600" aria-hidden />
              <p className="text-sm text-slate-500">Loading orders…</p>
            </div>
          )}

          {ordersQuery.isError && (
            <div className="rounded-2xl border border-red-200 bg-red-50/90 px-4 py-4">
              <p className="text-sm font-medium text-red-800">Could not load orders. Please try again.</p>
            </div>
          )}

          {!ordersQuery.isLoading && !ordersQuery.isError && (
            <>
              <div className="space-y-3">
                {paginatedOrders.map((order) => {
                  const meta = statusMeta(order.status);
                  const isBar = order.channel === ORDER_CHANNEL.BAR;
                  return (
                    <article
                      key={order._id || order.id}
                      className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50/80 to-white p-4 transition hover:border-amber-200/80 hover:shadow-md sm:flex-row sm:items-center sm:gap-4"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                        <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 to-amber-50 text-amber-900 ring-1 ring-amber-200/80">
                          <IconTable className="h-4 w-4 opacity-70" />
                          <span className="text-sm font-bold leading-tight">T{order.tableNumber}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-slate-900">
                              {order.itemName}
                              {order.quantity > 1 ? (
                                <span className="ml-1 text-slate-500">× {order.quantity}</span>
                              ) : null}
                            </p>
                            <span
                              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold ring-1 ${meta.ring} ${meta.bg} ${meta.text}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                              {meta.label}
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                              {isBar ? (
                                <IconCup className="h-3.5 w-3.5 text-amber-600" />
                              ) : (
                                <IconFlame className="h-3.5 w-3.5 text-orange-600" />
                              )}
                              {isBar ? 'Bar' : 'Kitchen'}
                            </span>
                            {order.guestName ? (
                              <span className="inline-flex items-center gap-1">
                                <IconUser className="h-3.5 w-3.5" />
                                {order.guestName}
                              </span>
                            ) : null}
                            {order.totalPrice ? (
                              <span className="font-medium text-slate-700">{order.totalPrice} ETB</span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-100 pt-3 sm:border-0 sm:pt-0">
                        <button
                          type="button"
                          disabled={serveMutation.isPending || order.status !== 'READY'}
                          onClick={() => serveMutation.mutate(order._id || order.id)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:from-emerald-700 hover:to-emerald-800 disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-400 disabled:shadow-none sm:flex-initial"
                        >
                          Mark served
                        </button>
                      </div>
                    </article>
                  );
                })}

                {orders.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-6 py-14 text-center">
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
                      <IconCart className="h-7 w-7 text-slate-300" />
                    </div>
                    <p className="text-sm font-medium text-slate-700">No active orders</p>
                    <p className="mt-1 text-sm text-slate-500">Tap <span className="font-medium text-amber-700">New order</span> to add a table order.</p>
                  </div>
                )}
              </div>

              {orders.length > ORDERS_PER_PAGE && (
                <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <IconChevronLeft className="h-4 w-4" />
                    Previous
                  </button>
                  <span className="text-sm font-medium text-slate-600">
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Next
                    <IconChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </section>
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
    </div>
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-900/20"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="waiter-order-modal-title"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-amber-50/80 to-white px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <IconPlus className="h-5 w-5" />
            </div>
            <h3 id="waiter-order-modal-title" className="text-lg font-bold text-slate-900">
              New order
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form className="space-y-5 p-5 sm:p-6" onSubmit={onSubmit}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <IconHash className="h-4 w-4 text-amber-600" />
                Table
              </label>
              <input
                name="tableNumber"
                type="text"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                placeholder="e.g. 5"
                value={form.tableNumber}
                onChange={onChange}
              />
            </div>
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <IconUser className="h-4 w-4 text-amber-600" />
                Guest <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <input
                name="guestName"
                type="text"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                placeholder="Name"
                value={form.guestName}
                onChange={onChange}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
              <IconCart className="h-4 w-4 text-amber-600" />
              Dish or drink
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

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
              <IconHash className="h-4 w-4 text-amber-600" />
              Quantity
            </label>
            <input
              name="quantity"
              type="number"
              min="1"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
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

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
              <IconNotes className="h-4 w-4 text-amber-600" />
              Notes
            </label>
            <textarea
              name="notes"
              rows={2}
              className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              placeholder="e.g. No onions, extra spicy"
              value={form.notes}
              onChange={onChange}
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3" role="alert">
              <p className="text-sm font-medium text-red-800">{error}</p>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="flex-1 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 py-3 text-sm font-semibold text-white shadow-lg shadow-amber-500/25 transition hover:from-amber-600 hover:to-amber-700 disabled:cursor-not-allowed disabled:opacity-70"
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
        className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-900 shadow-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
      >
        <span className={!value ? 'text-slate-400' : ''}>
          {isLoading
            ? 'Loading menu…'
            : selectedDish
              ? `${selectedDish.name} — ${selectedDish.price} ETB`
              : 'Select dish or drink'}
        </span>
        <svg
          className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1.5 flex max-h-80 w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="border-b border-slate-100 p-2.5">
            <div className="relative">
              <input
                type="text"
                placeholder="Search menu…"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setSelectedLetter(null);
                }}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-amber-400 focus:bg-white"
                autoFocus
              />
              <svg
                className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
          <div className="border-b border-slate-100 bg-slate-50/80 p-2">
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
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition-all ${
                      selectedLetter === letter
                        ? 'bg-amber-500 text-white shadow-sm'
                        : hasDishes
                          ? 'border border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:bg-amber-50'
                          : 'cursor-not-allowed bg-slate-100 text-slate-400'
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
                  className="rounded-md bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700 hover:bg-red-200"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto p-1">
            {filteredDishes.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500">No dishes found</div>
            ) : (
              filteredDishes.map((dish) => (
                <button
                  key={dish._id || dish.id}
                  type="button"
                  onClick={() => handleSelect(dish._id || dish.id)}
                  className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition-all ${
                    value === (dish._id || dish.id)
                      ? 'border border-amber-300 bg-amber-50 font-semibold text-amber-950'
                      : 'text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-medium">{dish.name}</span>
                  <span className="ml-2 text-slate-600">{dish.price} ETB</span>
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
    <div className="flex items-center gap-3 rounded-xl border border-amber-200/80 bg-gradient-to-r from-amber-50 to-white px-4 py-3 ring-1 ring-amber-100/80">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
        <IconCart className="h-5 w-5" />
      </div>
      <p className="text-sm font-medium text-slate-900">
        {dish.name} <span className="text-slate-500">× {qty}</span>
        <span className="ml-2 text-amber-800">{total} ETB</span>
      </p>
    </div>
  );
}

export default WaiterOrdersPage;
