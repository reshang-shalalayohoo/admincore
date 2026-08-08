"use client";
import { useEffect, useState } from "react";
import { DollarSign, Plus, Eye, CheckCircle2, Send, Download, X, Loader2, ChevronDown } from "lucide-react";
import api from "@/services/api";

interface Period { id: number; name: string; start_date: string; end_date: string; status: string; records_count: number; released_at: string | null; }
interface PayRecord { user_id: number; basic_salary: number; total_allowances: number; total_deductions: number; tax: number; gsis: number; pagibig: number; philhealth: number; loans: number; gross_pay: number; net_pay: number; days_worked: number; absences: number; user?: { first_name: string; last_name: string; employee_id: string; department: string; position: string }; }

export default function PayrollPage() {
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(true);
  const [showGenerate, setShowGenerate] = useState(false);
  const [viewPeriod, setViewPeriod] = useState<{ period: Period; records: PayRecord[] } | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", start_date: "", end_date: "" });

  const fetchPeriods = async () => { setLoading(true); try { const r = await api.get("/payroll/periods"); setPeriods(r.data.data || []); } catch {} setLoading(false); };
  useEffect(() => { fetchPeriods(); }, []);

  const handleGenerate = async () => {
    if (!form.name || !form.start_date || !form.end_date) return;
    setSaving(true);
    try { await api.post("/payroll/generate", form); setShowGenerate(false); fetchPeriods(); } catch {}
    setSaving(false);
  };

  const viewRecords = async (p: Period) => {
    try { const r = await api.get(`/payroll/periods/${p.id}/records`); setViewPeriod({ period: r.data.period, records: r.data.records }); } catch {}
  };

  const approvePeriod = async (id: number) => { await api.post(`/payroll/periods/${id}/approve`); fetchPeriods(); if (viewPeriod) viewRecords(viewPeriod.period); };
  const releasePeriod = async (id: number) => { await api.post(`/payroll/periods/${id}/release`); fetchPeriods(); if (viewPeriod) viewRecords(viewPeriod.period); };

  const statusBadge = (s: string) => {
    const cls = s === "Released" ? "bg-green-50 text-green-600 dark:bg-green-900/30" : s === "Approved" ? "bg-blue-50 text-blue-600 dark:bg-blue-900/30" : s === "Processing" ? "bg-amber-50 text-amber-600 dark:bg-amber-900/30" : "bg-slate-100 text-slate-500";
    return <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${cls}`}>{s}</span>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3"><DollarSign className="text-blue-600" size={26} /> Payroll Management</h2><p className="text-sm text-slate-400 mt-1">Generate and manage payroll periods.</p></div>
        <button onClick={() => { setForm({ name: "", start_date: "", end_date: "" }); setShowGenerate(true); }} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg transition-all"><Plus size={16} /> Generate Payroll</button>
      </div>

      {loading ? <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div> : (
        <div className="space-y-3">{periods.map(p => (
          <div key={p.id} className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3 mb-1"><h3 className="font-bold text-slate-800 dark:text-white">{p.name}</h3>{statusBadge(p.status)}</div>
                <p className="text-xs text-slate-400">{p.start_date} → {p.end_date} · {p.records_count} employee(s){p.released_at ? ` · Released ${new Date(p.released_at).toLocaleDateString()}` : ""}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => viewRecords(p)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700" title="View"><Eye size={16} className="text-slate-400" /></button>
                {p.status === "Draft" && <button onClick={() => approvePeriod(p.id)} className="p-2 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20" title="Approve"><CheckCircle2 size={16} className="text-green-600" /></button>}
                {p.status === "Approved" && <button onClick={() => releasePeriod(p.id)} className="p-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20" title="Release"><Send size={16} className="text-blue-600" /></button>}
              </div>
            </div>
          </div>
        ))}</div>
      )}

      {/* View Period Records */}
      {viewPeriod && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setViewPeriod(null)}><div className="absolute inset-0 bg-black/40 backdrop-blur-sm" /><div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-5xl w-full shadow-2xl border max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <button onClick={() => setViewPeriod(null)} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100"><X size={16} /></button>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-1">{viewPeriod.period.name}</h2>
        <p className="text-sm text-slate-400 mb-6">{viewPeriod.period.start_date} → {viewPeriod.period.end_date}</p>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-slate-50 dark:bg-slate-700/50 border-b">{["Employee","Basic","Allowances","Gross","Tax","GSIS","Pag-IBIG","PhilHealth","Total Deductions","Net Pay"].map(h=><th key={h} className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase whitespace-nowrap">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">{viewPeriod.records.map(r=>(
          <tr key={r.user_id}>
            <td className="px-3 py-3"><p className="font-medium text-slate-700 dark:text-slate-200">{r.user?.first_name} {r.user?.last_name}</p><p className="text-xs text-slate-400">{r.user?.department}</p></td>
            <td className="px-3 py-2">₱{Number(r.basic_salary).toLocaleString()}</td>
            <td className="px-3 py-2 text-green-600">₱{Number(r.total_allowances).toLocaleString()}</td>
            <td className="px-3 py-2 font-medium">₱{Number(r.gross_pay).toLocaleString()}</td>
            <td className="px-3 py-2 text-red-500">₱{Number(r.tax).toLocaleString()}</td>
            <td className="px-3 py-2 text-red-500">₱{Number(r.gsis).toLocaleString()}</td>
            <td className="px-3 py-2 text-red-500">₱{Number(r.pagibig).toLocaleString()}</td>
            <td className="px-3 py-2 text-red-500">₱{Number(r.philhealth).toLocaleString()}</td>
            <td className="px-3 py-2 text-red-500 font-medium">₱{Number(r.total_deductions).toLocaleString()}</td>
            <td className="px-3 py-2 font-bold text-blue-600">₱{Number(r.net_pay).toLocaleString()}</td>
          </tr>
        ))}</tbody></table></div>
        <div className="flex justify-between items-center mt-6 pt-4 border-t border-slate-100 dark:border-slate-700">
          <p className="text-sm text-slate-500">Total Net Payroll: <span className="text-lg font-bold text-blue-600">₱{viewPeriod.records.reduce((s, r) => s + Number(r.net_pay), 0).toLocaleString()}</span></p>
          <button className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50"><Download size={16} /> Export</button>
        </div>
      </div></div>)}

      {/* Generate Modal */}
      {showGenerate && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowGenerate(false)}><div className="absolute inset-0 bg-black/40 backdrop-blur-sm" /><div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-md w-full shadow-2xl border" onClick={e => e.stopPropagation()}>
        <button onClick={() => setShowGenerate(false)} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100"><X size={16} /></button>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-6">Generate Payroll</h2>
        <div className="space-y-4">
          <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Period Name</label><input value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="e.g. August 2026" className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Start Date</label><input type="date" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm" /></div>
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">End Date</label><input type="date" value={form.end_date} onChange={e => setForm({...form, end_date: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm" /></div>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100 dark:border-slate-700">
          <button onClick={() => setShowGenerate(false)} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
          <button onClick={handleGenerate} disabled={saving} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 disabled:opacity-50 flex items-center gap-2">{saving && <Loader2 size={16} className="animate-spin" />}Generate</button>
        </div>
      </div></div>)}
    </div>
  );
}
