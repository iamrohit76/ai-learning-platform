
import { useNotifications } from "../hooks/useNotifications";

function Dashboard() {
  const {
    notifications,
    unreadCount,
    loading,
    error,
    hasMore,
    loadMore,
    markAsRead,
    markAllAsRead,
    markingAll,
    deleteNotification,
    deletingId,
  } = useNotifications();

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-5xl">

        {/* Dashboard Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">
            Dashboard
          </h1>
          <p className="mt-2 text-slate-600">
            Welcome to your AI Learning Platform.
          </p>
        </div>

        {/* Statistics */}
        <div className="mb-8 grid gap-5 sm:grid-cols-2">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Total Loaded Notifications
            </p>
            <h2 className="mt-2 text-3xl font-bold text-blue-600">
              {notifications.length}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Unread Notifications
            </p>
            <h2 className="mt-2 text-3xl font-bold text-orange-500">
              {unreadCount}
            </h2>
          </div>
        </div>

        {/* Notifications */}
        <div className="rounded-xl bg-white p-6 shadow-sm">

          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Recent Notifications
              </h2>

              <span className="mt-2 inline-block rounded-full bg-blue-100 px-3 py-1 text-sm text-blue-700">
                {unreadCount} Unread
              </span>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                disabled={markingAll}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {markingAll ? "Updating..." : "Mark All as Read"}
              </button>
            )}
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* Loading */}
          {loading && notifications.length === 0 && (
            <p className="py-10 text-center text-slate-500">
              Loading notifications...
            </p>
          )}

          {/* Empty State */}
          {!loading && notifications.length === 0 && !error && (
            <div className="py-10 text-center text-slate-500">
              No notifications yet.
            </div>
          )}

          {/* Notification List */}
          {notifications.length > 0 && (
            <div className="space-y-3">
              {notifications.map((notification) => (
                <div
                  key={notification._id}
                  className={`rounded-lg border p-4 ${
                    notification.isRead
                      ? "border-slate-200 bg-white"
                      : "border-blue-200 bg-blue-50"
                  }`}
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">

                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-900">
                        {notification.title}
                      </h3>

                      <p className="mt-1 text-sm text-slate-600">
                        {notification.message}
                      </p>

                      <p className="mt-2 text-xs text-slate-400">
                        {new Date(
                          notification.createdAt
                        ).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!notification.isRead ? (
                        <>
                          <span className="rounded-full bg-blue-600 px-2 py-1 text-xs text-white">
                            New
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              markAsRead(notification._id)
                            }
                            className="rounded-lg border border-blue-600 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
                          >
                            Mark as Read
                          </button>
                        </>
                      ) : (
                        <span className="text-xs font-medium text-green-600">
                          Read
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          deleteNotification(notification._id)
                        }
                        disabled={deletingId !== null}
                        className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deletingId === notification._id
                          ? "Deleting..."
                          : "Delete"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {hasMore && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={loadMore}
                disabled={loading}
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {loading ? "Loading..." : "Load More"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
