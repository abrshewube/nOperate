import { useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchBarQueue, updateOrderStatus } from '../../services/ordersApi.js';

function BaristaQueuePage() {
  const { token, restaurant } = useAuth();
  const queryClient = useQueryClient();
  const audioRef = useRef(null);
  const previousCountRef = useRef(0);

  const queueQuery = useQuery({
    queryKey: ['barQueue'],
    queryFn: () => fetchBarQueue(token),
    enabled: Boolean(token),
    refetchInterval: 4000,
  });

  useEffect(() => {
    if (!queueQuery.data || queueQuery.isLoading) return;

    const currentCount = (queueQuery.data || []).length;

    if (currentCount > previousCountRef.current) {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
    }

    previousCountRef.current = currentCount;
  }, [queueQuery.data, queueQuery.isLoading]);

  const statusMutation = useMutation({
    mutationFn: ({ orderId, status }) =>
      updateOrderStatus(token, orderId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['barQueue'] });
    },
  });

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
            Barista Queue
          </p>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
          {restaurant?.name}
        </h1>
        <p className="text-sm sm:text-base text-gray-700">
          Active drink orders from the floor. Update status as you prepare them.
        </p>
      </header>

      <section className="rounded-3xl border-2 border-gray-200 bg-white p-4 sm:p-6 lg:p-8 shadow-lg">
        <header className="mb-4 sm:mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">
              Active Drinks
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-gray-600">
              Manage drink preparation status
            </p>
          </div>
          {queueQuery.isFetching && (
            <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
              Refreshing…
            </span>
          )}
        </header>

        {queueQuery.isLoading && (
          <div className="flex items-center justify-center py-12">
            <p className="text-gray-600">Loading queue...</p>
          </div>
        )}
        {queueQuery.isError && (
          <div className="rounded-xl border-2 border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">
              Could not load drink queue. Please try again.
            </p>
          </div>
        )}

        <div className="space-y-3">
          {(queueQuery.data || []).map((order) => (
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
                  className="rounded-xl bg-amber-500 px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-md transition-all hover:bg-amber-600 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                >
                  {order.status === 'PENDING'
                    ? 'Start'
                    : order.status === 'IN_PROGRESS'
                      ? 'Mark Ready'
                      : 'Update'}
                </button>
              </div>
            </article>
          ))}

          {(queueQuery.data || []).length === 0 && !queueQuery.isLoading && (
            <div className="rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-12 text-center">
              <p className="text-sm text-gray-500">
                No active drink orders.
              </p>
            </div>
          )}
        </div>
      </section>
    </section>
  );
}

export default BaristaQueuePage;


