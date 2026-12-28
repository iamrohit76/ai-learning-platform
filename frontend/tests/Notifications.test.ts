import { act, renderHook, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { NotificationsProvider, useNotifications } from "../src/hooks/useNotifications";

const api = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn() }));
vi.mock("../src/services/api", () => ({ default: api }));
vi.mock("../src/services/socket.service", () => ({ getSocket: () => null }));

const page = (...ids: string[]) => ({ data: { data: {
  notifications: ids.map(_id => ({ _id, isRead: false })),
  pagination: { page: 1, totalPages: 1 }, unreadCount: ids.length,
} } });

test("reading twice decrements once and refresh drops deleted rows", async () => {
  api.get.mockResolvedValueOnce(page("one", "two")).mockResolvedValueOnce(page("two"));
  const { result } = renderHook(useNotifications, { wrapper: NotificationsProvider });
  await waitFor(() => expect(result.current.unreadCount).toBe(2));
  await act(async () => {
    await Promise.all([result.current.markAsRead("one"), result.current.markAsRead("one")]);
  });
  expect(api.patch).toHaveBeenCalledTimes(1);
  expect(result.current.unreadCount).toBe(1);
  await act(async () => { await result.current.refreshNotifications(); });
  await waitFor(() => expect(result.current.notifications.map(item => item._id)).toEqual(["two"]));
});
