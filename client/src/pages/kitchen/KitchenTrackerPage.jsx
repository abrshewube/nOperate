import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { easeOutSmooth } from '../../motion/pageTransitions.js';
import { fetchKitchenQueue, updateOrderStatus } from '../../services/ordersApi.js';

function IconFlame({ className = 'h-6 w-6' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z" />
    </svg>
  );
}

function IconClock({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function IconTable({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
    </svg>
  );
}

function KitchenTrackerPage() {
  const { token, restaurant } = useAuth();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const audioRef = useRef(null);
  const previousPendingCountRef = useRef(0);

  const queueQuery = useQuery({
    queryKey: ['kitchenQueue'],
    queryFn: () => fetchKitchenQueue(token),
    enabled: Boolean(token),
    refetchInterval: 4000,
  });

  useEffect(() => {
    if (!queueQuery.data || queueQuery.isLoading) return;

    const currentPending = (queueQuery.data || []).filter(
      (o) => o.status === 'PENDING',
    ).length;

    if (currentPending > previousPendingCountRef.current) {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
    }

    previousPendingCountRef.current = currentPending;
  }, [queueQuery.data, queueQuery.isLoading]);

  const statusMutation = useMutation({
    mutationFn: ({ orderId, status }) =>
      updateOrderStatus(token, orderId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kitchenQueue'] });
    },
  });

  const orders = queueQuery.data || [];
  const pending = orders.filter((o) => o.status === 'PENDING');
  const inProgress = orders.filter((o) => o.status === 'IN_PROGRESS');
  const ready = orders.filter((o) => o.status === 'READY');

  const visible =
    statusFilter === 'PENDING'
      ? pending
      : statusFilter === 'IN_PROGRESS'
        ? inProgress
        : ready;

  return (
    <section className="mx-auto w-full max-w-5xl space-y-6 pb-4 sm:space-y-8">
      <audio
        ref={audioRef}
        src="/sound/notfication.mp3"
        preload="auto"
        className="hidden"
      />

      <Link
        to="/team"
        className="inline-flex items-center gap-2 rounded-xl border border-stone-200/90 bg-white/90 px-3 py-2 text-sm font-semibold text-stone-700 shadow-sm transition-[border-color,background-color,box-shadow,transform] duration-200 ease-out hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900 hover:shadow-md active:scale-[0.98]"
      >
        <svg className="h-4 w-4 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back to team
      </Link>

      <header className="relative overflow-hidden rounded-3xl border border-stone-200/80 bg-gradient-to-br from-orange-50/90 via-amber-50/50 to-stone-100/60 px-5 py-7 shadow-[0_24px_60px_-28px_rgba(154,52,18,0.18),0_12px_36px_-18px_rgba(28,25,23,0.1)] sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-orange-300/25 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-16 left-1/4 h-40 w-40 rounded-full bg-amber-400/20 blur-3xl" aria-hidden />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-orange-200/80 bg-gradient-to-br from-white to-orange-50 text-orange-700 shadow-lg shadow-orange-900/10 ring-1 ring-white/80">
              <IconFlame className="h-8 w-8" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-orange-900/75">Live queue</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
                {restaurant?.name}
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone-600 sm:text-base">
                Tickets from the floor — accept, cook, mark ready. Refreshes every few seconds; you&apos;ll hear a chime when new pending items arrive.
              </p>
            </div>
          </div>
          <div className="grid w-full grid-cols-3 gap-2 sm:max-w-md sm:gap-3 lg:w-auto lg:shrink-0">
            <button
              type="button"
              onClick={() => setStatusFilter('PENDING')}
              className={`rounded-2xl border px-2 py-3 text-center transition-[transform,box-shadow,border-color] duration-200 ease-out sm:px-4 active:scale-[0.98] ${
                statusFilter === 'PENDING'
                  ? 'border-amber-400/80 bg-gradient-to-b from-white to-amber-50 shadow-md shadow-amber-500/15 ring-1 ring-amber-200/60'
                  : 'border-stone-200/80 bg-white/60 hover:border-amber-200 hover:bg-white hover:shadow-sm'
              }`}
            >
              <p className="text-2xl font-bold tabular-nums text-stone-900 sm:text-3xl">{pending.length}</p>
              <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-stone-500 sm:text-xs">Pending</p>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('IN_PROGRESS')}
              className={`rounded-2xl border px-2 py-3 text-center transition-[transform,box-shadow,border-color] duration-200 ease-out sm:px-4 active:scale-[0.98] ${
                statusFilter === 'IN_PROGRESS'
                  ? 'border-amber-400/80 bg-gradient-to-b from-white to-amber-50 shadow-md shadow-amber-500/15 ring-1 ring-amber-200/60'
                  : 'border-stone-200/80 bg-white/60 hover:border-amber-200 hover:bg-white hover:shadow-sm'
              }`}
            >
              <p className="text-2xl font-bold tabular-nums text-stone-900 sm:text-3xl">{inProgress.length}</p>
              <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-stone-500 sm:text-xs">Cooking</p>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('READY')}
              className={`rounded-2xl border px-2 py-3 text-center transition-[transform,box-shadow,border-color] duration-200 ease-out sm:px-4 active:scale-[0.98] ${
                statusFilter === 'READY'
                  ? 'border-emerald-300/80 bg-gradient-to-b from-white to-emerald-50/80 shadow-md shadow-emerald-600/10 ring-1 ring-emerald-200/50'
                  : 'border-stone-200/80 bg-white/60 hover:border-emerald-200 hover:bg-white hover:shadow-sm'
              }`}
            >
              <p className="text-2xl font-bold tabular-nums text-emerald-800 sm:text-3xl">{ready.length}</p>
              <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-stone-500 sm:text-xs">Ready</p>
            </button>
          </div>
        </div>
      </header>

      <section className="overflow-hidden rounded-3xl border border-stone-200/85 bg-white/95 shadow-[0_22px_55px_-22px_rgba(28,25,23,0.14),0_10px_30px_-14px_rgba(180,83,9,0.08)] backdrop-blur-sm">
        <div className="border-b border-stone-100 bg-gradient-to-r from-stone-50/90 via-amber-50/25 to-orange-50/20 px-4 py-4 sm:px-7 sm:py-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-stone-900 sm:text-xl">Dish queue</h2>
              <p className="mt-0.5 text-sm text-stone-600">Filter with the tabs or the summary cards above.</p>
            </div>
            {queueQuery.isFetching && !queueQuery.isLoading && (
              <span className="inline-flex items-center gap-2 self-start rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 shadow-sm sm:self-center">
                <motion.span
                  className="h-1.5 w-1.5 rounded-full bg-amber-500"
                  aria-hidden
                  animate={{ opacity: [1, 0.35, 1] }}
                  transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
                />
                Syncing…
              </span>
            )}
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex w-full rounded-2xl border border-stone-200/90 bg-stone-100/80 p-1.5 shadow-inner">
              <StatusTab
                id="PENDING"
                label="Pending"
                count={pending.length}
                active={statusFilter}
                onChange={setStatusFilter}
                tone="amber"
              />
              <StatusTab
                id="IN_PROGRESS"
                label="In progress"
                count={inProgress.length}
                active={statusFilter}
                onChange={setStatusFilter}
                tone="orange"
              />
              <StatusTab
                id="READY"
                label="Ready"
                count={ready.length}
                active={statusFilter}
                onChange={setStatusFilter}
                tone="emerald"
              />
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-7">
          {queueQuery.isLoading && (
            <div className="flex flex-col items-center justify-center gap-3 py-16">
              <div
                className="h-10 w-10 animate-spin rounded-full border-2 border-amber-200 border-t-amber-600"
                aria-hidden
              />
              <p className="text-sm font-medium text-stone-500">Loading kitchen queue…</p>
            </div>
          )}
          {queueQuery.isError && (
            <div className="rounded-2xl border border-red-200 bg-red-50/90 p-4 shadow-sm">
              <p className="text-sm font-semibold text-red-800">
                Could not load kitchen queue. Please try again.
              </p>
            </div>
          )}

          <div className="space-y-3">
            {!queueQuery.isLoading &&
              !queueQuery.isError &&
              visible.map((order, index) => (
                <motion.article
                  key={order._id || order.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.42,
                    ease: easeOutSmooth,
                    delay: Math.min(index, 12) * 0.05,
                  }}
                  className="group relative overflow-hidden rounded-2xl border border-stone-200/80 bg-gradient-to-br from-white via-stone-50/30 to-amber-50/20 p-4 shadow-sm transition-[border-color,box-shadow,transform] duration-300 ease-out hover:border-amber-300/70 hover:shadow-lg hover:shadow-amber-900/5 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:p-5"
                >
                  <div
                    className={`absolute left-0 top-0 h-full w-1 rounded-l-2xl ${
                      order.status === 'READY'
                        ? 'bg-gradient-to-b from-emerald-400 to-emerald-600'
                        : order.status === 'IN_PROGRESS'
                          ? 'bg-gradient-to-b from-amber-400 to-orange-500'
                          : 'bg-gradient-to-b from-stone-300 to-stone-400'
                    }`}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1 pl-3 sm:pl-4">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/90 px-2.5 py-1 text-xs font-bold text-stone-800 shadow-sm ring-1 ring-stone-200/80">
                        <IconTable className="h-3.5 w-3.5 text-amber-600" />
                        Table {order.tableNumber}
                      </span>
                      <StatusPill status={order.status} />
                    </div>
                    <p className="text-lg font-bold leading-snug text-stone-900 sm:text-xl">{order.itemName}</p>
                    <p className="mt-1 text-sm text-stone-600">{order.guestName || 'Guest'}</p>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-stone-500">
                      <IconClock className="h-3.5 w-3.5 text-stone-400" />
                      {new Date(order.orderedAt).toLocaleTimeString()}
                    </p>
                  </div>
                  <div className="mt-4 flex shrink-0 items-center justify-end sm:mt-0 sm:justify-start">
                    <button
                      type="button"
                      disabled={statusMutation.isPending || order.status === 'READY'}
                      onClick={() =>
                        statusMutation.mutate({
                          orderId: order._id || order.id,
                          status:
                            order.status === 'PENDING'
                              ? 'IN_PROGRESS'
                              : 'READY',
                        })
                      }
                      className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition-[transform,box-shadow,filter] duration-200 ease-out hover:from-amber-600 hover:to-orange-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto active:scale-[0.98]"
                    >
                      {order.status === 'PENDING'
                        ? 'Accept & start'
                        : order.status === 'IN_PROGRESS'
                          ? 'Mark ready'
                          : 'Done'}
                    </button>
                  </div>
                </motion.article>
              ))}

            {!queueQuery.isLoading && !queueQuery.isError && visible.length === 0 && (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-gradient-to-b from-stone-50/90 to-amber-50/30 px-6 py-16 text-center shadow-inner">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-stone-200 bg-white text-stone-400 shadow-sm">
                  <IconFlame className="h-8 w-8 opacity-50" />
                </div>
                <p className="text-base font-semibold text-stone-800">All clear in this column</p>
                <p className="mt-1 text-sm text-stone-500">Switch tabs to see other tickets or wait for new orders.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </section>
  );
}

function StatusPill({ status }) {
  const map = {
    READY: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    IN_PROGRESS: 'border-amber-200 bg-amber-50 text-amber-900',
    PENDING: 'border-stone-200 bg-stone-100 text-stone-700',
  };
  const label =
    status === 'IN_PROGRESS' ? 'Cooking' : status === 'READY' ? 'Ready' : 'New';
  return (
    <span
      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${map[status] || map.PENDING}`}
    >
      {label}
    </span>
  );
}

function StatusTab({ id, label, count, active, onChange, tone }) {
  const isActive = active === id;
  const toneRing =
    tone === 'emerald'
      ? isActive
        ? 'ring-emerald-300/50'
        : ''
      : isActive
        ? 'ring-amber-300/50'
        : '';
  return (
    <button
      type="button"
      onClick={() => onChange(id)}
      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-2 text-center transition-[background-color,box-shadow,transform,color] duration-200 ease-out sm:flex-row sm:gap-2 sm:px-4 active:scale-[0.98] ${
        isActive
          ? `bg-white font-bold text-stone-900 shadow-md ring-1 ${toneRing}`
          : 'text-stone-600 hover:bg-white/70 hover:text-stone-900'
      }`}
    >
      <span className="truncate text-xs sm:text-sm">{label}</span>
      <span
        className={`tabular-nums text-[11px] font-bold sm:text-xs ${isActive ? 'text-amber-700' : 'text-stone-400'}`}
      >
        {count}
      </span>
    </button>
  );
}

export default KitchenTrackerPage;
