"use client";
import { useEffect, useState, useCallback } from "react";
import { CalendarOff, Plus, Search, CheckCircle2, XCircle, Clock, ChevronDown, X, Loader2, FileText, Printer } from "lucide-react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import api from "@/services/api";

interface LeaveReq { id: number; user_id: number; leave_type_id: number; start_date: string; end_date: string; total_days: number; reason: string; status: string; admin_remarks: string | null; created_at: string; user?: { first_name: string; last_name: string; employee_id: string; department: string }; leaveType?: { name: string; code: string }; approver?: { first_name: string; last_name: string } | null; }
interface LeaveType { id: number; name: string; code: string; default_days: number; }
interface Balance { id: number; user_id: number; leave_type_id: number; year: number; total_credits: number; used: number; remaining: number; user?: { first_name: string; last_name: string; employee_id: string }; leaveType?: { name: string; code: string }; }

const PIE_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

export default function LeavePage() {
  const [requests, setRequests] = useState<LeaveReq[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [types, setTypes] = useState<LeaveType[]>([]);
  const [analytics, setAnalytics] = useState<{ byType: never[]; byMonth: never[]; byStatus: never[] }>({ byType: [], byMonth: [], byStatus: [] });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [tab, setTab] = useState<"requests" | "balances" | "analytics">("requests");
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionModal, setActionModal] = useState<{ leave: LeaveReq; action: "approve" | "reject" } | null>(null);
  const [adminRemarks, setAdminRemarks] = useState("");
  const [employees, setEmployees] = useState<{ id: number; first_name: string; last_name: string }[]>([]);
  const [form, setForm] = useState({ user_id: "", leave_type_id: "", start_date: "", end_date: "", reason: "" });
  
  // Letter state
  const [viewLetterModal, setViewLetterModal] = useState<LeaveReq | null>(null);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const p: Record<string, string> = {};
      if (search) p.search = search;
      if (statusFilter !== "All") p.status = statusFilter;
      const res = await api.get("/leave", { params: p });
      setRequests(res.data.data || []);
    } catch {}
    setLoading(false);
  }, [search, statusFilter]);

  useEffect(() => {
    api.get("/leave/types").then(r => setTypes(r.data)).catch(() => {});
    api.get("/employees?per_page=100").then(r => setEmployees(r.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (tab === "requests") fetchRequests();
    else if (tab === "balances") api.get("/leave/balances").then(r => setBalances(r.data)).catch(() => {});
    else api.get("/leave/analytics").then(r => setAnalytics(r.data)).catch(() => {});
  }, [tab, fetchRequests]);

  const handleCreate = async () => {
    if (!form.user_id || !form.leave_type_id || !form.start_date || !form.end_date || !form.reason) return;
    setSaving(true);
    try { await api.post("/leave", form); setShowCreate(false); fetchRequests(); } catch {}
    setSaving(false);
  };

  const handleAction = async () => {
    if (!actionModal) return;
    await api.post(`/leave/${actionModal.leave.id}/${actionModal.action}`, { admin_remarks: adminRemarks });
    setActionModal(null); setAdminRemarks(""); fetchRequests();
  };

  const statusBadge = (s: string) => {
    const cls = s === "Approved" ? "bg-green-50 text-green-600 dark:bg-green-900/30" : s === "Pending" ? "bg-amber-50 text-amber-600 dark:bg-amber-900/30" : s === "Rejected" ? "bg-red-50 text-red-600 dark:bg-red-900/30" : "bg-slate-100 text-slate-500";
    return <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${cls}`}>{s}</span>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3"><CalendarOff className="text-blue-600" size={26} /> Leave Management</h2><p className="text-sm text-slate-400 mt-1">Manage leave requests and balances.</p></div>
        <button onClick={() => { setForm({ user_id: "", leave_type_id: "", start_date: "", end_date: "", reason: "" }); setShowCreate(true); }} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg transition-all"><Plus size={16} /> New Leave Request</button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex bg-slate-100 dark:bg-slate-700 rounded-xl p-1">
          {(["requests", "balances", "analytics"] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${tab === t ? "bg-white dark:bg-slate-800 shadow-sm text-blue-600" : "text-slate-500"}`}>{t}</button>)}
        </div>
        {tab === "requests" && <div className="flex gap-3 flex-1">
          <div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-sm focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200" /></div>
          <div className="relative"><select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="pl-4 pr-8 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-sm appearance-none text-slate-700 dark:text-slate-200"><option>All</option><option>Pending</option><option>Approved</option><option>Rejected</option></select><ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" /></div>
        </div>}
      </div>

      {tab === "requests" && (loading ? <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div> : (
        <div className="space-y-3">{requests.map(r => (
          <div key={r.id} className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2"><p className="font-semibold text-slate-700 dark:text-slate-200">{r.user?.first_name} {r.user?.last_name}</p>{statusBadge(r.status)}<span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/30 font-medium">{r.leaveType?.name}</span></div>
                <p className="text-sm text-slate-500 mb-1">{r.reason}</p>
                <p className="text-xs text-slate-400">{r.start_date} → {r.end_date} · {r.total_days} day(s) {r.approver ? `· Processed by ${r.approver.first_name} ${r.approver.last_name}` : ""}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setViewLetterModal(r)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-250 dark:border-slate-650 text-slate-600 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  <FileText size={13} /> View Letter
                </button>
                {r.status === "Pending" && <div className="flex gap-1.5">
                  <button onClick={() => { setActionModal({ leave: r, action: "approve" }); setAdminRemarks(""); }} className="p-2 rounded-lg bg-green-50 hover:bg-green-100 dark:bg-green-900/20" title="Approve"><CheckCircle2 size={16} className="text-green-600" /></button>
                  <button onClick={() => { setActionModal({ leave: r, action: "reject" }); setAdminRemarks(""); }} className="p-2 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-900/20" title="Reject"><XCircle size={16} className="text-red-500" /></button>
                </div>}
              </div>
            </div>
          </div>
        ))}</div>
      ))}

      {tab === "balances" && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">{["Employee","Leave Type","Credits","Used","Remaining"].map(h=><th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">{balances.map(b=>(
            <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
              <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">{b.user?.first_name} {b.user?.last_name}</td>
              <td className="px-4 py-3"><span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/30 font-medium">{b.leaveType?.name}</span></td>
              <td className="px-4 py-3">{b.total_credits}</td>
              <td className="px-4 py-3 text-amber-600 font-medium">{b.used}</td>
              <td className="px-4 py-3 text-green-600 font-bold">{b.remaining}</td>
            </tr>
          ))}</tbody></table></div>
        </div>
      )}

      {tab === "analytics" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700">
            <h3 className="font-bold text-slate-800 dark:text-white mb-4">Leave by Status</h3>
            <ResponsiveContainer width="100%" height={220}><PieChart><Pie data={analytics.byStatus} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="count" nameKey="status">{analytics.byStatus.map((_: unknown, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}</Pie><Tooltip contentStyle={{ background: "#1e293b", border: "none", borderRadius: 12, color: "#fff", fontSize: 12 }} /></PieChart></ResponsiveContainer>
            <div className="flex justify-center gap-4 mt-2">{analytics.byStatus.map((s: { status: string; count: number }, i: number) => <div key={s.status} className="flex items-center gap-2"><div className="w-3 h-3 rounded-full" style={{ background: PIE_COLORS[i] }} /><span className="text-xs text-slate-500">{s.status} ({s.count})</span></div>)}</div>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700">
            <h3 className="font-bold text-slate-800 dark:text-white mb-4">Monthly Leave Distribution</h3>
            <ResponsiveContainer width="100%" height={220}><BarChart data={analytics.byMonth}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94a3b8" }} /><YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} /><Tooltip contentStyle={{ background: "#1e293b", border: "none", borderRadius: 12, color: "#fff", fontSize: 12 }} /><Bar dataKey="count" fill="#3b82f6" radius={[6,6,0,0]} /></BarChart></ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Create Leave Modal */}
      {showCreate && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowCreate(false)}><div className="absolute inset-0 bg-black/40 backdrop-blur-sm" /><div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-lg w-full shadow-2xl border" onClick={e => e.stopPropagation()}>
        <button onClick={() => setShowCreate(false)} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100"><X size={16} /></button>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-6">New Leave Request</h2>
        <div className="space-y-4">
          <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Employee</label><select value={form.user_id} onChange={e => setForm({...form, user_id: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm"><option value="">Select</option>{employees.map(e=><option key={e.id} value={e.id}>{e.first_name} {e.last_name}</option>)}</select></div>
          <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Leave Type</label><select value={form.leave_type_id} onChange={e => setForm({...form, leave_type_id: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm"><option value="">Select</option>{types.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Start</label><input type="date" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm" /></div>
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">End</label><input type="date" value={form.end_date} onChange={e => setForm({...form, end_date: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm" /></div>
          </div>
          <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Reason</label><textarea value={form.reason} onChange={e => setForm({...form, reason: e.target.value})} rows={3} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm resize-none" /></div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100 dark:border-slate-700">
          <button onClick={() => setShowCreate(false)} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
          <button onClick={handleCreate} disabled={saving} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 disabled:opacity-50 flex items-center gap-2">{saving && <Loader2 size={16} className="animate-spin" />}Submit</button>
        </div>
      </div></div>)}

      {/* Approve/Reject Modal */}
      {actionModal && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setActionModal(null)}><div className="absolute inset-0 bg-black/40 backdrop-blur-sm" /><div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-sm w-full shadow-2xl border text-center" onClick={e => e.stopPropagation()}>
        {actionModal.action === "approve" ? <CheckCircle2 size={40} className="mx-auto text-green-500 mb-4" /> : <XCircle size={40} className="mx-auto text-red-500 mb-4" />}
        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">{actionModal.action === "approve" ? "Approve" : "Reject"} Leave?</h3>
        <p className="text-sm text-slate-400 mb-4">{actionModal.leave.user?.first_name} {actionModal.leave.user?.last_name} — {actionModal.leave.total_days} day(s)</p>
        <textarea value={adminRemarks} onChange={e => setAdminRemarks(e.target.value)} placeholder="Remarks (optional)" rows={2} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm resize-none mb-4" />
        <div className="flex gap-3"><button onClick={() => setActionModal(null)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-600">Cancel</button><button onClick={handleAction} className={`flex-1 py-2.5 rounded-xl text-sm font-semibold text-white ${actionModal.action === "approve" ? "bg-green-600" : "bg-red-500"}`}>{actionModal.action === "approve" ? "Approve" : "Reject"}</button></div>
      </div></div>)}

      {/* Leave Letter Modal */}
      {viewLetterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => setViewLetterModal(null)}>
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-2xl w-full shadow-2xl border border-slate-150 dark:border-slate-750 animate-fade-in-up flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
            <button onClick={() => setViewLetterModal(null)} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700">
              <X size={16} />
            </button>
            
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100 dark:border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="text-blue-600" size={20} /> Generated Leave Letter
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Official Document of Request</p>
              </div>
              <button
                onClick={() => {
                  const printContents = document.getElementById("printable-leave-letter")?.innerHTML;
                  if (!printContents) return;
                  const win = window.open("", "_blank");
                  if (!win) return;
                  win.document.write(`
                    <html>
                      <head>
                        <title>Leave Application Letter</title>
                        <style>
                          body { font-family: 'Times New Roman', Times, serif; padding: 40px; color: #000; background: #fff; line-height: 1.5; font-size: 14px; }
                          .letter-head { text-align: right; font-size: 11px; color: #555; margin-bottom: 30px; font-family: Arial, sans-serif; }
                          .letter-date { margin-bottom: 20px; }
                          .letter-address { margin-bottom: 25px; font-weight: bold; font-family: Arial, sans-serif; }
                          .letter-salutation { margin-bottom: 20px; }
                          .letter-body { text-align: justify; margin-bottom: 20px; text-indent: 40px; }
                          .letter-signature { margin-top: 40px; }
                          .letter-footer { margin-top: 50px; padding-top: 20px; border-top: 1px solid #eee; font-size: 11px; font-family: Arial, sans-serif; display: flex; justify-content: space-between; }
                        </style>
                      </head>
                      <body>${printContents}</body>
                    </html>
                  `);
                  win.document.close();
                  setTimeout(() => win.print(), 500);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors mr-6"
              >
                <Printer size={13} /> Print Letter
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto pr-2 bg-slate-50 dark:bg-slate-900 rounded-xl p-6 border border-slate-100 dark:border-slate-800">
              <div id="printable-leave-letter" className="bg-white text-slate-800 p-8 rounded-lg shadow-sm font-serif min-h-[500px] border border-slate-200/50">
                <div className="letter-head text-right text-xs text-slate-500 mb-6 font-sans">
                  <p className="font-bold text-slate-750">AdminCore System Document</p>
                  <p>Ref: LEAVE-REQ-{viewLetterModal.id.toString().padStart(6, '0')}</p>
                </div>

                <div className="letter-date mb-6">
                  {new Date(viewLetterModal.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                </div>

                <div className="letter-address mb-6 leading-relaxed font-sans text-sm">
                  <p className="font-bold text-slate-800">THE ADMINISTRATOR OFFICER</p>
                  <p>Administrative Services & HR Division</p>
                  <p>AdminCore Academy</p>
                </div>

                <p className="letter-salutation mb-4">Dear Sir / Madam,</p>

                <div className="letter-body mb-6 text-justify leading-relaxed text-sm text-slate-750" style={{ textIndent: '40px' }}>
                  I am writing to formally request a leave of absence for a total duration of <strong>{viewLetterModal.total_days} day(s)</strong>, 
                  commencing on <strong>{new Date(viewLetterModal.start_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</strong> and 
                  concluding on <strong>{new Date(viewLetterModal.end_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</strong>. 
                  This request is filed under the category of <strong>{viewLetterModal.leaveType?.name || "General Leave"}</strong>.
                </div>

                <div className="letter-body mb-6 text-justify leading-relaxed text-sm text-slate-750" style={{ textIndent: '40px' }}>
                  The purpose of this leave is: <em>"{viewLetterModal.reason}"</em>. I have made all necessary arrangements to ensure that my active duties, files, 
                  and classroom responsibilities are covered or delegated appropriately during my absence, ensuring zero disruption to department operations.
                </div>

                <div className="letter-body mb-6 text-justify leading-relaxed text-sm text-slate-750" style={{ textIndent: '40px' }}>
                  Thank you very much for your time, consideration, and understanding regarding this request.
                </div>

                <div className="letter-signature mt-8 pt-4">
                  <p className="mb-1 font-serif">Sincerely yours,</p>
                  <div className="h-8"></div>
                  <p className="font-bold text-slate-800 uppercase font-sans text-sm">{viewLetterModal.user?.first_name} {viewLetterModal.user?.last_name}</p>
                  <p className="text-xs text-slate-500 font-sans">{viewLetterModal.user?.department || "Faculty Member"} · ID: {viewLetterModal.user?.employee_id || "N/A"}</p>
                </div>

                <div className="letter-footer mt-10 pt-4 border-t border-slate-100 text-xs text-slate-400 font-sans flex justify-between items-center">
                  <div>
                    <span className="font-semibold text-slate-500">Letter Status:</span>{' '}
                    <span className={`font-bold ${
                      viewLetterModal.status === 'Approved' ? 'text-green-600' :
                      viewLetterModal.status === 'Rejected' ? 'text-red-500' : 'text-amber-500'
                    }`}>{viewLetterModal.status}</span>
                  </div>
                  {viewLetterModal.approver && (
                    <div className="text-right">
                      <p>Approved By: <span className="font-semibold">{viewLetterModal.approver.first_name} {viewLetterModal.approver.last_name}</span></p>
                      {viewLetterModal.admin_remarks && <p>Remarks: "{viewLetterModal.admin_remarks}"</p>}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setViewLetterModal(null)}
                className="px-6 py-2.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-650 text-slate-700 dark:text-slate-200 rounded-xl text-sm font-semibold transition-colors"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
