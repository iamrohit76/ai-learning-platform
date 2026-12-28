import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ChevronLeft, ChevronRight, Eye, LoaderCircle, Search, Users, X } from "lucide-react";
import { getAdminUser, getAdminUsers, updateAdminUserRole, updateAdminUserStatus, type AccountStatus, type AdminRole, type AdminUser } from "../services/adminUsers.service";

const LIMIT = 20;

export default function AdminUsers({ roleFilter }: { roleFilter?: AdminRole } = {}) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<"" | AdminRole>(roleFilter || "");
  const [accountStatus, setAccountStatus] = useState<"" | AccountStatus>("");
  const [sort, setSort] = useState<"-createdAt" | "createdAt" | "name" | "-name">("-createdAt");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminUser | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [currentAdminId] = useState(readCurrentUserId);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getAdminUsers({ page, limit: LIMIT, search: search.trim() || undefined, role: role || undefined, accountStatus: accountStatus || undefined, sort });
      setUsers(result.users);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(1, result.pagination.totalPages));
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Users could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [accountStatus, page, role, search, sort]);

  useEffect(() => {
    const request = window.setTimeout(() => void load(), search ? 250 : 0);
    return () => window.clearTimeout(request);
  }, [load, search]);

  const openDetails = async (userId: string) => {
    setDetailLoading(true);
    setActionError("");
    try { setDetail(await getAdminUser(userId)); }
    catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setActionError(response.response?.data?.message || "User details could not be loaded.");
    } finally { setDetailLoading(false); }
  };

  const changeRole = async (user: AdminUser, nextRole: AdminRole) => {
    if (user._id === currentAdminId || nextRole === user.role) return;
    if (!window.confirm(`Change ${user.name}'s role from ${user.role} to ${nextRole}?`)) return;
    setUpdatingId(user._id);
    setActionError("");
    try { await updateAdminUserRole(user._id, nextRole); await load(); }
    catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setActionError(response.response?.data?.message || "User role could not be updated.");
    } finally { setUpdatingId(null); }
  };

  const changeStatus = async (user: AdminUser, nextStatus: AccountStatus) => {
    if (user._id === currentAdminId || nextStatus === user.accountStatus) return;
    if (!window.confirm(`Change ${user.name}'s account status to ${nextStatus}?${nextStatus === "active" ? "" : " This will end their active access."}`)) return;
    setUpdatingId(user._id);
    setActionError("");
    try { await updateAdminUserStatus(user._id, nextStatus); await load(); }
    catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setActionError(response.response?.data?.message || "Account status could not be updated.");
    } finally { setUpdatingId(null); }
  };

  return <main className="mx-auto max-w-7xl space-y-6">
    <header><p className="flex items-center gap-2 text-sm font-semibold text-indigo-600"><Users size={16}/>Platform management</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">User Management</h1><p className="mt-2 text-slate-600">Search platform accounts, inspect user details, and manage roles and access.</p></header>
    {actionError && <div role="alert" className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"><AlertCircle size={17} className="mt-0.5 shrink-0"/>{actionError}</div>}

    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4"><label className="relative"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input aria-label="Search users" placeholder="Search name or email" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"/></label><select aria-label="Filter by role" value={role} onChange={(event) => { setRole(event.target.value as "" | AdminRole); setPage(1); }} className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">All roles</option><option value="student">Students</option><option value="instructor">Instructors</option><option value="admin">Administrators</option></select><select aria-label="Filter by status" value={accountStatus} onChange={(event) => { setAccountStatus(event.target.value as "" | AccountStatus); setPage(1); }} className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">All account statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="suspended">Suspended</option></select><select aria-label="Sort users" value={sort} onChange={(event) => { setSort(event.target.value as typeof sort); setPage(1); }} className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="-createdAt">Newest registrations</option><option value="createdAt">Oldest registrations</option><option value="name">Name A–Z</option><option value="-name">Name Z–A</option></select></div></section>

    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-bold text-slate-900">Platform users</h2><p className="mt-1 text-sm text-slate-500">{total} matching accounts</p></div>{loading && <LoaderCircle size={18} className="animate-spin text-indigo-600"/>}</div>{error ? <div className="p-6"><div role="alert" className="text-sm text-amber-800">{error}</div><button type="button" onClick={() => void load()} className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Retry</button></div> : users.length === 0 && !loading ? <div className="p-10 text-center"><Users size={28} className="mx-auto text-slate-400"/><p className="mt-3 font-semibold text-slate-800">No matching users</p><p className="mt-1 text-sm text-slate-500">Change the search or filters to see other accounts.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Account status</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Registered</th><th className="px-4 py-3">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{users.map((user) => { const isSelf = user._id === currentAdminId; const isUpdating = updatingId === user._id; return <tr key={user._id}><td className="px-4 py-3"><p className="font-semibold text-slate-900">{user.name}</p><p className="text-xs text-slate-500">{user.email}</p></td><td className="px-4 py-3"><select aria-label={`Role for ${user.name}`} value={user.role} disabled={isSelf || isUpdating} onChange={(event) => void changeRole(user, event.target.value as AdminRole)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs capitalize disabled:bg-slate-50 disabled:text-slate-500"><option value="student">Student</option><option value="instructor">Instructor</option><option value="admin">Admin</option></select></td><td className="px-4 py-3"><select aria-label={`Status for ${user.name}`} value={user.accountStatus} disabled={isSelf || isUpdating} onChange={(event) => void changeStatus(user, event.target.value as AccountStatus)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs capitalize disabled:bg-slate-50 disabled:text-slate-500"><option value="active">Active</option><option value="inactive">Inactive</option><option value="suspended">Suspended</option></select></td><td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${user.isEmailVerified ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{user.isEmailVerified ? "Verified" : "Unverified"}</span></td><td className="px-4 py-3 text-slate-600">{date(user.createdAt)}</td><td className="px-4 py-3"><button type="button" onClick={() => void openDetails(user._id)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Eye size={14}/>Details</button>{isUpdating && <span className="ml-2 text-xs text-slate-500">Saving…</span>}</td></tr>; })}</tbody></table></div>}{!error && <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3"><p className="text-xs text-slate-500">Page {page} of {totalPages}</p><div className="flex gap-2"><button type="button" aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"><ChevronLeft size={16}/></button><button type="button" aria-label="Next page" disabled={page >= totalPages || loading} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"><ChevronRight size={16}/></button></div></div>}</section>

    {detailLoading && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40 p-4"><div className="rounded-xl bg-white p-6 text-sm text-slate-600"><LoaderCircle className="mr-2 inline animate-spin" size={16}/>Loading user details…</div></div>}
    {detail && <UserDetails user={detail} onClose={() => setDetail(null)}/>}
  </main>;
}

function UserDetails({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section role="dialog" aria-modal="true" aria-labelledby="admin-user-details-title" className="w-full max-w-lg rounded-2xl bg-white shadow-xl"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 id="admin-user-details-title" className="font-bold text-slate-900">User details</h2><button type="button" aria-label="Close user details" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18}/></button></div><div className="space-y-4 p-5">{user.profile.avatar && <img src={user.profile.avatar} alt={`${user.name} profile`} className="h-16 w-16 rounded-full object-cover"/>}<Detail label="Name" value={user.name}/><Detail label="Email" value={user.email}/><Detail label="Role" value={user.role}/><Detail label="Account status" value={user.accountStatus}/><Detail label="Email verified" value={user.isEmailVerified ? "Yes" : "No"}/><Detail label="Registered" value={date(user.createdAt)}/>{user.profile.bio && <Detail label="Bio" value={user.profile.bio}/ >}{user.profile.phone && <Detail label="Phone" value={user.profile.phone}/>}</div><div className="border-t border-slate-100 px-5 py-4 text-right"><button type="button" onClick={onClose} className="rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700">Close</button></div></section></div>;
}

function Detail({ label, value }: { label: string; value: string }) { return <div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 break-words text-sm text-slate-900">{value}</p></div>; }
function readCurrentUserId() { try { return JSON.parse(sessionStorage.getItem("user") || "{}").id || ""; } catch { return ""; } }
function date(value: string) { const parsed = new Date(value); return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString(); }
