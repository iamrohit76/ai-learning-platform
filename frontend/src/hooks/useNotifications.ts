
import { useCallback, useEffect, useState } from "react";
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

export const useNotifications = () => {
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

  // FETCH NOTIFICATIONS
  const fetchNotifications = useCallback(async (pageNumber = 1) => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<NotificationApiResponse>(
        "/notifications",
        {
          params: { page: pageNumber, limit: 10 },
        }
      );

      const data = response.data.data;

      if (pageNumber === 1) {
        setNotifications((previous) => {
          const incomingIds = new Set(
            data.notifications.map((item) => item._id)
          );

          const realtimeItems = previous.filter(
            (item) => !incomingIds.has(item._id)
          );

          return [...realtimeItems, ...data.notifications];
        });

        setUnreadCount(data.unreadCount);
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
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to load notifications."
        );
      } else if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // LOAD SAVED NOTIFICATIONS
  useEffect(() => {
    fetchNotifications(1);
  }, [fetchNotifications]);

  // REAL-TIME NOTIFICATION LISTENER
  useEffect(() => {
    const socket = getSocket();

    if (!socket) return;

    const handleNewNotification = (
      notification: RealtimeNotification
    ) => {
      setNotifications((previous) => {
        if (previous.some((item) => item._id === notification._id)) {
          return previous;
        }

        return [notification, ...previous];
      });

      if (!notification.isRead) {
        setUnreadCount((previous) => previous + 1);
      }
    };

    socket.on("notification:new", handleNewNotification);

    return () => {
      socket.off("notification:new", handleNewNotification);
    };
  }, []);

  // MARK ONE NOTIFICATION AS READ
  const markAsRead = async (notificationId: string) => {
    const notification = notifications.find(
      (item) => item._id === notificationId
    );

    if (!notification || notification.isRead) return;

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

  return {
    notifications,
    unreadCount,
    loading,
    error,
    hasMore,
    markingAll,
    deletingId,
    loadMore,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refreshNotifications: () => fetchNotifications(1),
  };
};
