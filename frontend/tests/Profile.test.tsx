import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import Profile from "../src/pages/Profile";
import { getMyProfile, updateMyProfile, uploadProfileAvatar } from "../src/services/user.service";

vi.mock("../src/services/user.service", () => ({
  getMyProfile: vi.fn(), updateMyProfile: vi.fn(), uploadProfileAvatar: vi.fn(), changeMyPassword: vi.fn(),
}));
vi.mock("../src/services/socket.service", () => ({ disconnectSocket: vi.fn() }));
vi.mock("../src/hooks/useNotifications", () => ({
  useNotifications: () => ({ unreadCount: 12, notifications: [] }),
}));

const profile = {
  id: "1", name: "Rohit Kumar", email: "krohit38903@gmail.com", role: "student", isEmailVerified: true,
  accountStatus: "active", createdAt: "2026-12-16T12:00:00Z",
  profile: { avatar: "", bio: "Student", phone: "" },
};

test("keeps edits and membership during photo upload, then saves the study track", async () => {
  const user = userEvent.setup();
  vi.mocked(getMyProfile).mockResolvedValue(profile);
  const photo = { ...profile, profile: { ...profile.profile, avatar: "https://example.org/avatar.png" } };
  delete (photo as {createdAt?: string}).createdAt;
  vi.mocked(uploadProfileAvatar).mockResolvedValue(photo);
  vi.mocked(updateMyProfile).mockResolvedValue({ ...photo, profile: { ...photo.profile, studyTrack: "Computer Science" } });
  render(<Profile/>);
  await user.type(await screen.findByLabelText("Study Track / Major"), "Computer Science");
  await user.upload(screen.getByLabelText("Change profile picture"), new File(["photo"], "pic.png", {type: "image/png"}));
  expect(await screen.findByText("Profile picture updated.")).toBeVisible();
  expect(screen.getByText(/Since Dec 16, 2026/)).toBeVisible();
  expect(screen.getByLabelText("Study Track / Major")).toHaveValue("Computer Science");
  await user.click(screen.getByText("Save Changes"));
  await waitFor(() => expect(updateMyProfile).toHaveBeenCalledWith({name: profile.name, phone: "", bio: "Student", studyTrack: "Computer Science"}));
  expect(await screen.findByText("Changes saved.")).toBeVisible();
});

test("switches sections and reveals only the requested password", async () => {
  const user = userEvent.setup();
  vi.mocked(getMyProfile).mockResolvedValue(profile);
  render(<Profile/>);
  await user.click(await screen.findByText("Security & Password"));
  expect(screen.queryByText("Full Name")).toBeNull();
  await user.click(screen.getByLabelText("Show New Password"));
  expect(screen.getByLabelText("New Password")).toHaveAttribute("type", "text");
  expect(screen.getByLabelText("Current Password")).toHaveAttribute("type", "password");
  await user.click(screen.getByText("Notifications"));
  expect(screen.getByText("12 unread")).toBeVisible();
  expect(screen.queryByText("Subscriptions & Billing")).toBeNull();
  expect(screen.queryByText("Connected Accounts")).toBeNull();
});
