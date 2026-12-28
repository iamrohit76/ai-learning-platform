
import { createContext, createElement, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import axios from "axios";
import api from "../services/api";
import { getSocket } from "../services/socket.service";

export interface RealtimeNotification {
  _id: string;
  title: string;
  message: string;
  type: string;
  relatedId: string | null;
  relatedModel: string | null;
  isRead: boolean;
  createdAt: string;
}

interface NotificationApiResponse {
  success: boolean;
  data: {
    notifications: RealtimeNotification[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
    unreadCount: number;
  };
}

export interface NotificationsState {
  notifications: RealtimeNotification[];
  unreadCount: number;
  loading: boolean;
  error: string;
  hasMore: boolean;
  markingAll: boolean;
  deletingId: string | null;
  realtimeNotification: RealtimeNotification | null;
  dismissRealtimeNotification: () => void;
  loadMore: () => void;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
  refreshNotifications: () => void;
}

const NotificationsContext = createContext<NotificationsState | null>(null);

export const NotificationsProvider = ({ children }: { children: ReactNode }) => {
  const value = useNotificationsState();
  return createElement(NotificationsContext.Provider, { value }, children);
};

export const useNotifications = (): NotificationsState => {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error("useNotifications must be used within NotificationsProvider.");
  return context;
};

const useNotificationsState = (): NotificationsState => {
  const [notifications, setNotifications] = useState<
    RealtimeNotification[]
  >([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [realtimeNotification, setRealtimeNotification] = useState<RealtimeNotification | null>(null);
  const seenRealtimeIds = useRef(new Set<string>());
  const arrivals = useRef<Map<string, RealtimeNotification> | null>(null);
  const requestId = useRef(0);
  const markingRead = useRef(new Set<string>());

  // FETCH NOTIFICATIONS
  const fetchNotifications = useCallback(async (pageNumber = 1) => {
    const current = ++requestId.current;
    const duringRefresh = new Map<string, RealtimeNotification>();
    arrivals.current = pageNumber === 1 ? duringRefresh : null;
    try {
      setLoading(true);
      setError("");

      const response = await api.get<NotificationApiResponse>(
        "/notifications",
        {
          params: { page: pageNumber, limit: 10 },
        }
      );

      if (current !== requestId.current) return;
      const data = response.data.data;
      data.notifications.forEach((item) => seenRealtimeIds.current.add(item._id));

      if (pageNumber === 1) {
        // Keep only events received during this fetch, never stale pages or deleted rows.
        const incomingIds = new Set(data.notifications.map(item => item._id));
        const pending = [...duringRefresh.values()].reverse().filter(item => !incomingIds.has(item._id));
        setNotifications([...pending, ...data.notifications]);
        setUnreadCount(data.unreadCount + pending.filter(item => !item.isRead).length);
      } else {
        setNotifications((previous) => {
          const existingIds = new Set(
            previous.map((item) => item._id)
          );

          return [
            ...previous,
            ...data.notifications.filter(
              (item) => !existingIds.has(item._id)
            ),
          ];
        });
      }

      setPage(data.pagination.page);
      setHasMore(data.pagination.page < data.pagination.totalPages);
    } catch (err: unknown) {
      if (current !== requestId.current) return;
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to load notifications."
        );
      } else if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      if (current === requestId.current) {
        arrivals.current = null;
        setLoading(false);
      }
    }
  }, []);

  // LOAD SAVED NOTIFICATIONS
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchNotifications(1);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchNotifications]);

  // REAL-TIME NOTIFICATION LISTENER
  useEffect(() => {
    const handleNewNotification = (
      notification: RealtimeNotification
    ) => {
      if (seenRealtimeIds.current.has(notification._id)) return;
      seenRealtimeIds.current.add(notification._id);
      arrivals.current?.set(notification._id, notification);

      setNotifications((previous) => {
        if (previous.some((item) => item._id === notification._id)) {
          return previous;
        }

        return [notification, ...previous];
      });

      if (!notification.isRead) {
        setUnreadCount((previous) => previous + 1);
      }
      setRealtimeNotification(notification);
    };

    let subscribedSocket: ReturnType<typeof getSocket> = null;
    const subscribe = () => {
      const socket = getSocket();
      if (!socket || socket === subscribedSocket) return;
      subscribedSocket?.off("notification:new", handleNewNotification);
      subscribedSocket = socket;
      socket.on("notification:new", handleNewNotification);
    };
    const handleSocketReady = () => subscribe();

    subscribe();
    window.addEventListener("app:socket-ready", handleSocketReady);

    return () => {
      window.removeEventListener("app:socket-ready", handleSocketReady);
      subscribedSocket?.off("notification:new", handleNewNotification);
    };
  }, []);

  // MARK ONE NOTIFICATION AS READ
  const markAsRead = async (notificationId: string) => {
    const notification = notifications.find(
      (item) => item._id === notificationId
    );

    if (!notification || notification.isRead || markingRead.current.has(notificationId)) return;
    markingRead.current.add(notificationId);

    try {
      setError("");

      await api.patch(
        `/notifications/${notificationId}/read`,
        {}
      );

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === notificationId
            ? { ...item, isRead: true }
            : item
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to mark notification as read."
        );
      } else if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      markingRead.current.delete(notificationId);
    }
  };

  // MARK ALL NOTIFICATIONS AS READ
  const markAllAsRead = async () => {
    if (unreadCount === 0 || markingAll) return;

    try {
      setMarkingAll(true);
      setError("");

      await api.patch("/notifications/read-all", {});

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true,
        }))
      );

      setUnreadCount(0);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to mark all notifications as read."
        );
      } else if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      setMarkingAll(false);
    }
  };

  // DELETE ONE NOTIFICATION
  const deleteNotification = async (notificationId: string) => {
    if (deletingId) return;

    const notification = notifications.find(
      (item) => item._id === notificationId
    );

    if (!notification) return;

    try {
      setDeletingId(notificationId);
      setError("");

      await api.delete(`/notifications/${notificationId}`);

      setNotifications((previous) =>
        previous.filter((item) => item._id !== notificationId)
      );

      if (!notification.isRead) {
        setUnreadCount((previous) => Math.max(0, previous - 1));
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to delete notification."
        );
      } else if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      setDeletingId(null);
    }
  };

  // LOAD MORE
  const loadMore = () => {
    if (!loading && hasMore) {
      fetchNotifications(page + 1);
    }
  };

  const dismissRealtimeNotification = useCallback(() => {
    setRealtimeNotification(null);
  }, []);

  return {
    notifications,
    unreadCount,
    loading,
    error,
    hasMore,
    markingAll,
    deletingId,
    realtimeNotification,
    dismissRealtimeNotification,
    loadMore,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refreshNotifications: () => fetchNotifications(1),
  };
};
