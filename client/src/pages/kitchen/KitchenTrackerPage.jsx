import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchKitchenQueue, updateOrderStatus } from '../../services/ordersApi.js';

function KitchenTrackerPage() {
  const { token, restaurant } = useAuth();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('PENDING');

  const queueQuery = useQuery({
    queryKey: ['kitchenQueue'],
    queryFn: () => fetchKitchenQueue(token),
    enabled: Boolean(token),
    refetchInterval: 4000,
  });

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
    <section className="space-y-4">
      <header>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-amber-400">
          Kitchen Tracker
        </p>
        <h1 className="text-2xl font-semibold text-zinc-50">
          {restaurant?.name} — Kitchen queue
        </h1>
        <p className="text-xs text-zinc-400">
          Orders received from waiters. Update status as you start and finish dishes.
        </p>
      </header>

      <section className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4 text-xs">
        <header className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <span className="text-sm font-semibold text-zinc-50">
            Active dishes
          </span>
          <div className="inline-flex rounded-full border border-stone-700 bg-stone-900/80 p-1 text-[11px] font-medium text-zinc-300">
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
              label={`Completed (${ready.length})`}
              active={statusFilter}
              onChange={setStatusFilter}
            />
          </div>
          {queueQuery.isFetching && (
            <span className="text-[10px] text-zinc-400">Refreshing…</span>
          )}
        </header>

        {queueQuery.isLoading && (
          <p className="text-zinc-300">Loading queue...</p>
        )}
        {queueQuery.isError && (
          <p className="text-rose-300">
            Could not load kitchen queue. Please try again.
          </p>
        )}

        <div className="space-y-2">
          {visible.map((order) => (
            <article
              key={order._id || order.id}
              className="flex items-center justify-between rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-2"
            >
              <div>
                <p className="text-xs font-medium text-zinc-100">
                  Table {order.tableNumber} — {order.itemName}
                </p>
                <p className="text-[11px] text-zinc-400">
                  {order.guestName || 'Guest'} •{' '}
                  {new Date(order.orderedAt).toLocaleTimeString()}
                </p>
              </div>
              <div className="flex items-center gap-2 text-[10px]">
                <span
                  className={`rounded-full px-2 py-0.5 ${
                    order.status === 'READY'
                      ? 'bg-emerald-500/10 text-emerald-300'
                      : order.status === 'IN_PROGRESS'
                        ? 'bg-amber-500/10 text-amber-300'
                        : 'bg-zinc-700/40 text-zinc-200'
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
                  className="rounded-full border border-amber-500/60 px-3 py-1 text-[10px] font-medium text-amber-300 hover:bg-amber-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {order.status === 'PENDING'
                    ? 'Accept'
                    : order.status === 'IN_PROGRESS'
                      ? 'Mark ready'
                      : 'Ready'}
                </button>
              </div>
            </article>
          ))}

          {visible.length === 0 && !queueQuery.isLoading && (
            <p className="py-4 text-center text-[11px] text-zinc-400">
              No dishes in this column.
            </p>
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
      className={`rounded-full px-4 py-1.5 transition ${
        isActive
          ? 'bg-amber-500 text-stone-950'
          : 'text-zinc-400 hover:text-zinc-100'
      }`}
    >
      {label}
    </button>
  );
}

export default KitchenTrackerPage;


