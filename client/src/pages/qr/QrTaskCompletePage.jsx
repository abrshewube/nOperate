import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { apiClient } from '../../services/apiClient.js';

function QrTaskCompletePage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [locationError, setLocationError] = useState('');

  const taskQuery = useQuery({
    queryKey: ['qrTask', taskId],
    queryFn: async () => {
      const res = await apiClient.get(`/tasks/${taskId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return res.data;
    },
    enabled: Boolean(token && taskId),
  });

  const completeMutation = useMutation({
    mutationFn: async (coords) => {
      const res = await apiClient.patch(
        `/tasks/${taskId}/complete`,
        coords || {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      return res.data;
    },
    onSuccess: () => {
      // After completing, go back to daily operations
      navigate('/team/daily-operations', { replace: true });
    },
    onError: (error) => {
      const message =
        error?.response?.data?.message ||
        'Could not complete this checklist item. Please try again.';
      setLocationError(message);
    },
  });

  if (!token) {
    return (
      <section className="flex min-h-[50vh] items-center justify-center px-4">
        <div className="max-w-md rounded-3xl border-2 border-gray-200 bg-white p-6 shadow-lg text-center space-y-3">
          <h1 className="text-xl font-bold text-gray-900">Sign in required</h1>
          <p className="text-sm text-gray-600">
            Please sign in to your staff account, then scan this QR code again to
            complete the checklist item.
          </p>
        </div>
      </section>
    );
  }

  if (taskQuery.isLoading) {
    return (
      <section className="flex min-h-[50vh] items-center justify-center px-4">
        <div className="max-w-md rounded-3xl border-2 border-gray-200 bg-white p-6 shadow-lg text-center space-y-2">
          <p className="text-sm font-medium text-gray-700">Loading task details...</p>
        </div>
      </section>
    );
  }

  if (taskQuery.isError || !taskQuery.data) {
    return (
      <section className="flex min-h-[50vh] items-center justify-center px-4">
        <div className="max-w-md rounded-3xl border-2 border-red-200 bg-red-50 p-6 shadow-lg text-center space-y-2">
          <h1 className="text-lg font-bold text-red-800">Task not found</h1>
          <p className="text-sm text-red-700">
            This QR link is invalid or the task is not assigned to your account.
          </p>
        </div>
      </section>
    );
  }

  const task = taskQuery.data;
  const isCompleted = task.status === 'COMPLETED' || Boolean(task.completedAt);

  const handleComplete = () => {
    setLocationError('');

    // For QR-verified tasks, try to capture current location
    if (task.requiresQrScan && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          // eslint-disable-next-line no-console
          console.log('[nOperate QR task complete] geolocation', {
            latitude,
            longitude,
            accuracyMeters: accuracy,
          });
          completeMutation.mutate({
            latitude,
            longitude,
            ...(accuracy != null && Number.isFinite(accuracy)
              ? { accuracyMeters: accuracy }
              : {}),
          });
        },
        (err) => {
          console.error(err);
          setLocationError(
            'We could not access your location. Please allow location access and scan the QR code again at your station.',
          );
          // Still send request without coords – backend will enforce and show message if required
          completeMutation.mutate({});
        },
        {
          enableHighAccuracy: true,
          timeout: 8000,
          maximumAge: 0,
        },
      );
    } else {
      // Non-QR tasks or no geolocation available
      completeMutation.mutate({});
    }
  };

  return (
    <section className="flex min-h-[60vh] items-center justify-center px-4 py-8">
      <div className="w-full max-w-md rounded-3xl border-2 border-gray-200 bg-white p-6 sm:p-8 shadow-xl space-y-6">
        <header className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-600">
            QR Checklist Confirmation
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            {task.title}
          </h1>
          {task.requiresQrScan && (
            <p className="text-xs font-semibold text-amber-700">
              This step is designed to be confirmed on-site via QR code.
            </p>
          )}
        </header>

        {task.description && (
          <p className="text-sm text-gray-700 leading-relaxed">
            {task.description}
          </p>
        )}

        <div className="space-y-3">
          <div className="rounded-2xl border border-dashed border-amber-200 bg-amber-50 px-4 py-3 text-xs text-gray-700">
            <p>
              You&apos;re about to mark this checklist item as{' '}
              <span className="font-semibold text-gray-900">completed</span> for
              today.
            </p>
            <p className="mt-1">
              This page is opened by scanning the QR code at your station so we
              can verify you&apos;re on-site before completing tasks.
            </p>
          </div>

          {locationError && (
            <div className="rounded-xl border-2 border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              {locationError}
            </div>
          )}

          {isCompleted && !locationError && (
            <div className="rounded-xl border-2 border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
              This checklist item has already been completed.
            </div>
          )}

          <button
            type="button"
            onClick={handleComplete}
            disabled={completeMutation.isPending || isCompleted}
            className="w-full rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {completeMutation.isPending
              ? 'Marking as completed...'
              : isCompleted
                ? 'Already completed'
                : 'Mark as completed'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate('/team/daily-operations')}
          className="w-full text-center text-xs font-semibold text-gray-600 hover:text-gray-900"
        >
          ← Back to Daily Operations
        </button>
      </div>
    </section>
  );
}

export default QrTaskCompletePage;


