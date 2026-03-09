import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchBarQueue, updateOrderStatus } from '../../services/ordersApi.js';

function BaristaQueuePage() {
  const { token, restaurant } = useAuth();
  const queryClient = useQueryClient();

  const queueQuery = useQuery({
    queryKey: ['barQueue'],
    queryFn: () => fetchBarQueue(token),
    enabled: Boolean(token),
    refetchInterval: 4000,
  });

  const statusMutation = useMutation({
    mutationFn: ({ orderId, status }) =>
      updateOrderStatus(token, orderId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['barQueue'] });
    },
  });

  return (
    <section className="space-y-4">
      <header>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-emerald-400">
          Barista Queue
        </p>
        <h1 className="text-2xl font-semibold text-zinc-50">
          {restaurant?.name} — Drink orders
        </h1>
        <p className="text-xs text-zinc-400">
          Active drink orders from the floor. Update status as you prepare them.
        </p>
      </header>

      <section className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4 text-xs">
        <header className="mb-3 flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-zinc-50">
            Active drinks
          </span>
          {queueQuery.isFetching && (
            <span className="text-[10px] text-zinc-400">Refreshing…</span>
          )}
        </header>

        {queueQuery.isLoading && (
          <p className="text-zinc-300">Loading queue...</p>
        )}
        {queueQuery.isError && (
          <p className="text-rose-300">
            Could not load drink queue. Please try again.
          </p>
        )}

        <div className="space-y-2">
          {(queueQuery.data || []).map((order) => (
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
                  disabled={statusMutation.isPending}
                  onClick={() =>
                    statusMutation.mutate({
                      orderId: order._id || order.id,
                      status:
                        order.status === 'PENDING'
                          ? 'IN_PROGRESS'
                          : 'READY',
                    })
                  }
                  className="rounded-full border border-emerald-500/60 px-3 py-1 text-[10px] font-medium text-emerald-300 hover:bg-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {order.status === 'PENDING'
                    ? 'Start'
                    : order.status === 'IN_PROGRESS'
                      ? 'Mark ready'
                      : 'Update'}
                </button>
              </div>
            </article>
          ))}

          {(queueQuery.data || []).length === 0 && !queueQuery.isLoading && (
            <p className="py-4 text-center text-[11px] text-zinc-400">
              No active drink orders.
            </p>
          )}
        </div>
      </section>
    </section>
  );
}

export default BaristaQueuePage;


