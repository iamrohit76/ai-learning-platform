import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  AlertCircle,
  CalendarDays,
  Camera,
  CheckCircle2,
  GraduationCap,
  Loader2,
  LockKeyhole,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  Upload,
  User,
} from "lucide-react";
import {
  changeMyPassword,
  getMyProfile,
  updateMyProfile,
  uploadProfileAvatar,
  type UserProfile,
} from "../services/user.service";
import { clearAuthStorage } from "../services/authStorage";

export default function InstructorProfile() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [phone, setPhone] = useState("");
  const [avatar, setAvatar] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [profileMessage, setProfileMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [error, setError] = useState("");

  const syncSessionUser = (updated: UserProfile) => {
    sessionStorage.setItem(
      "user",
      JSON.stringify({
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        isEmailVerified: updated.isEmailVerified,
      })
    );
    window.dispatchEvent(new Event("auth-change"));
  };

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        setLoading(true);
        const profile = await getMyProfile();
        if (!active) return;
        setUser(profile);
        setName(profile.name || "");
        setBio(profile.profile?.bio || "");
        setPhone(profile.profile?.phone || "");
        setAvatar(profile.profile?.avatar || "");
        syncSessionUser(profile);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unable to load profile.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const handleAvatarFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setError("");
    setProfileMessage("");
    try {
      const updated = await uploadProfileAvatar(file);
      setUser(updated);
      setAvatar(updated.profile?.avatar || "");
      syncSessionUser(updated);
      setProfileMessage("Profile photo uploaded successfully.");
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Could not upload image. Try pasting a valid URL.");
    } finally {
      setUploadingAvatar(false);
      event.target.value = "";
    }
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setProfileMessage("");
    try {
      const payload: { name: string; bio: string; phone?: string; avatar?: string } = {
        name: name.trim(),
        bio: bio.trim(),
      };
      if (phone.trim()) payload.phone = phone.trim();
      if (avatar.trim()) payload.avatar = avatar.trim();

      const updated = await updateMyProfile(payload);
      setUser(updated);
      setName(updated.name);
      setBio(updated.profile?.bio || "");
      setPhone(updated.profile?.phone || "");
      setAvatar(updated.profile?.avatar || "");
      syncSessionUser(updated);
      setProfileMessage("Instructor profile updated successfully.");
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordMessage("");
    setError("");
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }
    setChangingPassword(true);
    try {
      const response = await changeMyPassword({ currentPassword, newPassword });
      setPasswordMessage(response.message || "Password changed. Please sign in again.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      clearAuthStorage();
      window.dispatchEvent(new Event("auth-change"));
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Unable to change password.");
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="animate-spin text-indigo-600" size={30} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
        <AlertCircle className="mx-auto text-rose-500" size={28} />
        <p className="mt-3 font-semibold text-rose-700">{error || "Unable to load profile."}</p>
      </div>
    );
  }

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
          <GraduationCap size={15} /> Instructor Studio
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Instructor Profile & Credentials
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your teaching bio, contact info, profile image, and password.
        </p>
      </header>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={17} /> {error}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-indigo-100 text-xl font-bold text-indigo-700">
              {user.profile?.avatar ? (
                <img src={user.profile.avatar} alt={user.name} className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full w-full place-items-center">{initials}</div>
              )}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
              <p className="text-sm text-slate-500">{user.email}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-indigo-700">
                  {user.role}
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-emerald-700">
                  {user.accountStatus}
                </span>
              </div>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            {uploadingAvatar ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            Upload Photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => void handleAvatarFile(e)}
              disabled={uploadingAvatar}
              className="hidden"
            />
          </label>
        </div>

        <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <Mail size={17} className="text-indigo-600" />
            <div>
              <p className="text-[11px] text-slate-400">Email</p>
              <p className="font-medium text-slate-800">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck size={17} className="text-indigo-600" />
            <div>
              <p className="text-[11px] text-slate-400">Role</p>
              <p className="font-medium capitalize text-slate-800">{user.role}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <CalendarDays size={17} className="text-indigo-600" />
            <div>
              <p className="text-[11px] text-slate-400">Joined</p>
              <p className="font-medium text-slate-800">
                {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-2.5">
          <User size={19} className="text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">Instructor Information</h2>
        </div>

        {profileMessage && (
          <div role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
            <CheckCircle2 size={17} /> {profileMessage}
          </div>
        )}

        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              Full Name
              <input
                required
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Phone Number
              <div className="relative mt-1.5">
                <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  pattern="\+?[0-9]{7,15}"
                  placeholder="+919876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </label>
            <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
              Profile Image URL
              <div className="relative mt-1.5">
                <Camera size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="url"
                  placeholder="https://example.com/avatar.png"
                  value={avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </label>
            <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
              Instructor Bio
              <textarea
                rows={3}
                maxLength={500}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share your teaching background and expertise..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </label>
          </div>
          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              Save Changes
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-2.5">
          <LockKeyhole size={19} className="text-amber-600" />
          <h2 className="text-base font-bold text-slate-900">Change Password</h2>
        </div>

        {passwordMessage && (
          <div role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 size={17} /> {passwordMessage}
          </div>
        )}

        <form onSubmit={(e) => void handleChangePassword(e)} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Current Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              New Password
              <input
                type="password"
                required
                minLength={8}
                maxLength={72}
                pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,72}"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Confirm Password
              <input
                type="password"
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </label>
          </div>
          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={changingPassword}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {changingPassword ? <Loader2 size={15} className="animate-spin" /> : <LockKeyhole size={15} />}
              Update Password
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
