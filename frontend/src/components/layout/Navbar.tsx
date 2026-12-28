
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  LogOut,
  ChevronDown,
  UserRound,
  Settings,
} from "lucide-react";

import {
  getMyProfile,
  type UserProfile,
} from "../../services/user.service";

import { disconnectSocket } from "../../services/socket.service";
import { logoutUser } from "../../services/auth.service";
import { clearAuthStorage } from "../../services/authStorage";
import NotificationDropdown from "../NotificationDropdown";
import GlobalSearchBar from "../GlobalSearchBar";

interface NavbarProps {
  onMenuClick?: () => void;
}

interface StoredUser {
  name?: string;
  email?: string;
}

function Navbar({ onMenuClick }: NavbarProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const [profileOpen, setProfileOpen] = useState(false);
  const [user, setUser] = useState<StoredUser>({});
  const [avatar, setAvatar] = useState("");

  // LOAD USER PROFILE
  useEffect(() => {
    let active = true;

    const loadUser = async () => {
      try {
        const profile: UserProfile = await getMyProfile();

        if (!active) return;

        setUser({
          name: profile.name,
          email: profile.email,
        });

        setAvatar(profile.profile?.avatar || "");

        sessionStorage.setItem(
          "user",
          JSON.stringify({
            id: profile.id,
            name: profile.name,
            email: profile.email,
            role: profile.role,
            isEmailVerified: profile.isEmailVerified,
          })
        );
      } catch {
        try {
          const storedUser = sessionStorage.getItem("user");

          if (active) {
            setUser(storedUser ? JSON.parse(storedUser) : {});
          }
        } catch {
          if (active) setUser({});
        }
      }
    };

    void loadUser();

    return () => {
      active = false;
    };
  }, [location.pathname]);

  const displayName = user.name || "Student";
  const initial = displayName.charAt(0).toUpperCase();

  // LOGOUT
  const handleLogout = () => {
    void logoutUser();

    // Disconnect authenticated Socket.IO connection
    disconnectSocket();

    // Clear authentication data
    clearAuthStorage();

    // Clear local profile state
    setUser({});
    setAvatar("");
    setProfileOpen(false);

    // Redirect to login
    navigate("/login", { replace: true });
  };

  // OPEN PROFILE
  const handleProfile = () => {
    setProfileOpen(false);
    navigate("/profile");
  };

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">

      {/* Left Section */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu size={22} />
        </button>

        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Learning Dashboard
          </h2>

          <p className="hidden text-sm text-slate-500 sm:block">
            Continue your learning journey
          </p>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-2 sm:gap-4">

        <GlobalSearchBar />

        {/* Notifications */}
        <NotificationDropdown />

        {/* Profile Dropdown */}
        <div className="relative border-l border-slate-200 pl-3 sm:pl-4">
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            aria-expanded={profileOpen}
            className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-slate-50"
          >
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
              {avatar ? (
                <img
                  src={avatar}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                initial
              )}
            </div>

            <div className="hidden text-left sm:block">
              <p className="max-w-32 truncate text-sm font-semibold text-slate-800">
                {displayName}
              </p>

              <p className="max-w-32 truncate text-xs text-slate-500">
                {user.email || "Student Account"}
              </p>
            </div>

            <ChevronDown
              size={16}
              className="hidden text-slate-400 sm:block"
            />
          </button>

          {profileOpen && (
            <>
              <button
                type="button"
                aria-label="Close profile menu"
                onClick={() => setProfileOpen(false)}
                className="fixed inset-0 z-40 cursor-default"
              />

              <div className="absolute right-0 top-14 z-50 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">

                <div className="border-b border-slate-100 px-3 py-3">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {displayName}
                  </p>

                  <p className="truncate text-xs text-slate-500">
                    {user.email || "Student Account"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleProfile}
                  className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <UserRound size={17} />
                  My Profile
                </button>

                <button
                  type="button"
                  onClick={handleProfile}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <Settings size={17} />
                  Account Settings
                </button>

                <div className="my-2 border-t border-slate-100" />

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-600 transition hover:bg-red-50"
                >
                  <LogOut size={17} />
                  Logout
                </button>

              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
