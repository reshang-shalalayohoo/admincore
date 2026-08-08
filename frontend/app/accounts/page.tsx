"use client";

import { useEffect, useState, useCallback } from "react";
import { UserCog, Search, Shield, ShieldOff, KeyRound, ChevronDown, CheckCircle2, XCircle, Clock, Activity, Eye, X } from "lucide-react";
import api from "@/services/api";

interface Account {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  account_status: string;
  created_at: string;
  employee_id: string;
  is_online?: boolean; // online/offline state
}

interface Log {
  id: number;
  action: string;
  module: string;
  description: string;
  created_at: string;
  user?: { first_name: string; last_name: string; username: string };
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [tab, setTab] = useState<"accounts" | "logs">("accounts");
  const [resetModal, setResetModal] = useState<Account | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [roleModal, setRoleModal] = useState<Account | null>(null);
  const [newRole, setNewRole] = useState("");
  const [viewModal, setViewModal] = useState<Account | null>(null);

  const fetchAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const p: Record<string, string> = {};
      if (search) p.search = search;
      if (statusFilter) p.status = statusFilter;
      const res = await api.get("/accounts", { params: p });
      const data = res.data.data || [];
      setAccounts(data);
    } catch {}
    setLoading(false);
  }, [search, statusFilter]);

  const fetchLogs = async () => {
    try {
      const res = await api.get("/accounts/audit-logs");
      setLogs(res.data.data || []);
    } catch {}
  };

  useEffect(() => {
    if (tab === "accounts") fetchAccounts();
    else fetchLogs();
  }, [tab, fetchAccounts]);

  const activate = async (id: number) => {
    await api.post(`/accounts/${id}/activate`);
    fetchAccounts();
    if (viewModal && viewModal.id === id) {
      setViewModal(prev => prev ? { ...prev, account_status: "Active" } : null);
    }
  };

  const disable = async (id: number) => {
    await api.post(`/accounts/${id}/disable`);
    fetchAccounts();
    if (viewModal && viewModal.id === id) {
      setViewModal(prev => prev ? { ...prev, account_status: "Inactive" } : null);
    }
  };

  const resetPassword = async () => {
    if (!resetModal || !newPassword) return;
    await api.post(`/accounts/${resetModal.id}/reset-password`, { password: newPassword });
    setResetModal(null);
    setNewPassword("");
  };

  const updateRole = async () => {
    if (!roleModal || !newRole) return;
    await api.post(`/accounts/${roleModal.id}/role`, { role: newRole });
    setRoleModal(null);
    fetchAccounts();
  };

  const statusIcon = (s: string) =>
    s === "Active" ? (
      <CheckCircle2 size={14} className="text-green-500" />
    ) : s === "Pending Approval" ? (
      <Clock size={14} className="text-amber-500" />
    ) : (
      <XCircle size={14} className="text-red-500" />
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
            <UserCog className="text-blue-600" size={26} /> Manage Accounts
          </h2>
          <p className="text-sm text-slate-400 mt-1">Manage user accounts, roles, and permissions.</p>
        </div>
        <div className="flex bg-slate-100 dark:bg-slate-700 rounded-xl p-1">
          <button
            onClick={() => setTab("accounts")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === "accounts" ? "bg-white dark:bg-slate-800 shadow-sm text-blue-600" : "text-slate-500"
            }`}
          >
            Accounts
          </button>
          <button
            onClick={() => setTab("logs")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === "logs" ? "bg-white dark:bg-slate-800 shadow-sm text-blue-600" : "text-slate-500"
            }`}
          >
            <Activity size={14} className="inline mr-1" />
            Audit Logs
          </button>
        </div>
      </div>

      {tab === "accounts" ? (
        <>
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search accounts..."
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200"
              />
            </div>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="pl-4 pr-8 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200 appearance-none"
              >
                <option value="">All Statuses</option>
                <option>Active</option>
                <option>Pending Approval</option>
                <option>Inactive</option>
              </select>
              <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
            </div>
          ) : (
            <div className="grid gap-3">
              {accounts.map(a => (
                <div
                  key={a.id}
                  className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-sm font-bold">
                          {a.first_name[0]}
                          {a.last_name[0]}
                        </div>
                        <div
                          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-slate-800 ${
                            a.is_online ? "bg-green-500" : "bg-slate-400"
                          }`}
                        />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-700 dark:text-slate-200">
                          {a.first_name} {a.last_name}
                        </p>
                        <p className="text-xs text-slate-400">
                          @{a.username} · {a.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                        {statusIcon(a.account_status)} {a.account_status}
                      </span>
                      <span className="text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 font-medium">
                        {a.role}
                      </span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => setViewModal(a)}
                          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-500"
                          title="View Details"
                        >
                          <Eye size={15} />
                        </button>
                        {a.account_status !== "Active" && (
                          <button
                            onClick={() => activate(a.id)}
                            className="p-2 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20 text-green-600"
                            title="Activate / Accept"
                          >
                            <Shield size={15} />
                          </button>
                        )}
                        {a.account_status === "Active" && (
                          <button
                            onClick={() => disable(a.id)}
                            className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500"
                            title="Disable / Decline"
                          >
                            <ShieldOff size={15} />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setResetModal(a);
                            setNewPassword("");
                          }}
                          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400"
                          title="Reset Password"
                        >
                          <KeyRound size={15} />
                        </button>
                        <button
                          onClick={() => {
                            setRoleModal(a);
                            setNewRole(a.role);
                          }}
                          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400"
                          title="Change Role"
                        >
                          <UserCog size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">
                  {["User", "Action", "Module", "Description", "Time"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {logs.map(l => (
                  <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-200">
                      {l.user ? `${l.user.first_name} ${l.user.last_name}` : "System"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/30 font-medium">
                        {l.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{l.module}</td>
                    <td className="px-4 py-3 text-slate-500 max-w-xs truncate">{l.description}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{new Date(l.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Account Details View Modal */}
      {viewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setViewModal(null)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div
            className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-md w-full shadow-2xl border border-slate-150 dark:border-slate-750 animate-fade-in-up"
            onClick={e => e.stopPropagation()}
          >
            <button onClick={() => setViewModal(null)} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700">
              <X size={16} />
            </button>
            
            <div className="text-center mb-6">
              <div className="relative inline-block">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xl font-bold mx-auto mb-3">
                  {viewModal.first_name[0]}
                  {viewModal.last_name[0]}
                </div>
                <div
                  className={`absolute bottom-3 right-0 w-4 h-4 rounded-full border-2 border-white dark:border-slate-800 ${
                    viewModal.is_online ? "bg-green-500" : "bg-slate-400"
                  }`}
                />
              </div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                {viewModal.first_name} {viewModal.last_name}
              </h3>
              <p className="text-xs text-slate-400 mt-1">@{viewModal.username}</p>
            </div>

            <div className="space-y-3.5 text-sm mb-6">
              <div className="flex justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                <span className="text-slate-400">Employee ID</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">{viewModal.employee_id || "—"}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                <span className="text-slate-400">Official Email</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">{viewModal.email}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                <span className="text-slate-400">System Role</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">{viewModal.role}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                <span className="text-slate-400">Current Status</span>
                <span className="font-semibold text-slate-750 dark:text-slate-200 flex items-center gap-1.5">
                  {statusIcon(viewModal.account_status)} {viewModal.account_status}
                </span>
              </div>
              <div className="flex justify-between pb-2">
                <span className="text-slate-400">Session Status</span>
                <span className={`font-bold ${viewModal.is_online ? "text-green-500" : "text-slate-450"}`}>
                  {viewModal.is_online ? "● Online" : "○ Offline"}
                </span>
              </div>
            </div>

            {/* Approval Controls / Action state buttons inside View Modal */}
            {viewModal.account_status === "Pending Approval" ? (
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => activate(viewModal.id)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-green-600 hover:bg-green-700 hover:shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  <Shield size={16} /> Accept Account
                </button>
                <button
                  onClick={() => disable(viewModal.id)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 hover:shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  <ShieldOff size={16} /> Decline
                </button>
              </div>
            ) : (
              <button
                onClick={() => setViewModal(null)}
                className="w-full py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors"
              >
                Close View
              </button>
            )}
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setResetModal(null)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-sm w-full shadow-2xl border" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Reset Password</h3>
            <p className="text-sm text-slate-400 mb-4">
              For: {resetModal.first_name} {resetModal.last_name}
            </p>
            <input
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm mb-4"
            />
            <div className="flex gap-3">
              <button onClick={() => setResetModal(null)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-600">
                Cancel
              </button>
              <button onClick={resetPassword} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600">
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Role Modal */}
      {roleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setRoleModal(null)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-sm w-full shadow-2xl border" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Change Role</h3>
            <p className="text-sm text-slate-400 mb-4">
              For: {roleModal.first_name} {roleModal.last_name}
            </p>
            <select
              value={newRole}
              onChange={e => setNewRole(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm mb-4"
            >
              <option>Teacher</option>
              <option>Administrator Officer</option>
              <option>Head Teacher</option>
              <option>Registrar</option>
            </select>
            <div className="flex gap-3">
              <button onClick={() => setRoleModal(null)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-600">
                Cancel
              </button>
              <button onClick={updateRole} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600">
                Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
