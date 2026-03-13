import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchKitchenQueue, updateOrderStatus } from '../../services/ordersApi.js';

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
            Kitchen Tracker
          </p>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
          {restaurant?.name}
        </h1>
        <p className="text-sm sm:text-base text-gray-700">
          Orders received from waiters. Update status as you start and finish dishes.
        </p>
      </header>

      <section className="rounded-3xl border-2 border-gray-200 bg-white p-4 sm:p-6 lg:p-8 shadow-lg">
        <header className="mb-4 sm:mb-6 flex flex-col gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">
              Active Dishes
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-gray-600">
              Manage dish preparation status
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-1 min-w-0 rounded-2xl bg-gray-100 p-1.5 border border-gray-200">
              <StatusTab
                id="PENDING"
                label={`Pending (${pending.length})`}
                active={statusFilter}
                onChange={setStatusFilter}
              />
              <StatusTab
                id="IN_PROGRESS"
                label={`In Progress (${inProgress.length})`}
                active={statusFilter}
                onChange={setStatusFilter}
              />
              <StatusTab
                id="READY"
                label={`Ready (${ready.length})`}
                active={statusFilter}
                onChange={setStatusFilter}
              />
            </div>
            {queueQuery.isFetching && (
              <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
                Refreshing…
              </span>
            )}
          </div>
        </header>

        {queueQuery.isLoading && (
          <div className="flex items-center justify-center py-12">
            <p className="text-gray-600">Loading queue...</p>
          </div>
        )}
        {queueQuery.isError && (
          <div className="rounded-xl border-2 border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">
              Could not load kitchen queue. Please try again.
            </p>
          </div>
        )}

        <div className="space-y-3">
          {visible.map((order) => (
            <article
              key={order._id || order.id}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border-2 border-gray-200 bg-gray-50 p-4 sm:px-5 sm:py-4 transition-all hover:border-amber-300 hover:bg-amber-50/30 hover:shadow-md"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-base sm:text-lg font-bold text-gray-900">
                    Table {order.tableNumber}
                  </p>
                  <div className="h-1 w-1 rounded-full bg-gray-400"></div>
                  <p className="text-base sm:text-lg font-bold text-gray-900 truncate">
                    {order.itemName}
                  </p>
                </div>
                <p className="text-xs sm:text-sm text-gray-600 mb-1">
                  {order.guestName || 'Guest'}
                </p>
                <p className="text-xs text-gray-500">
                  {new Date(order.orderedAt).toLocaleTimeString()}
                </p>
              </div>
              <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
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
                    statusMutation.isPending || order.status === 'READY'
                  }
                  onClick={() =>
                    statusMutation.mutate({
                      orderId: order._id || order.id,
                      status:
                        order.status === 'PENDING'
                          ? 'IN_PROGRESS'
                          : 'READY',
                    })
                  }
                  className="rounded-xl bg-amber-500 px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-md transition-all hover:bg-amber-600 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                >
                  {order.status === 'PENDING'
                    ? 'Accept'
                    : order.status === 'IN_PROGRESS'
                      ? 'Mark Ready'
                      : 'Ready'}
                </button>
              </div>
            </article>
          ))}

          {visible.length === 0 && !queueQuery.isLoading && (
            <div className="rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-12 text-center">
              <p className="text-sm text-gray-500">
                No dishes in this column.
              </p>
            </div>
          )}
        </div>
      </section>
    </section>
  );
}

function StatusTab({ id, label, active, onChange }) {
  const isActive = active === id;
  return (
    <button
      type="button"
      onClick={() => onChange(id)}
      className={`rounded-xl px-2 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold transition-all flex-1 sm:flex-initial ${
        isActive
          ? 'bg-white text-amber-600 shadow-md'
          : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
      }`}
    >
      {label}
    </button>
  );
}

export default KitchenTrackerPage;


