"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { CalendarCheck, Search, Plus, Download, Printer, X, Loader2, ChevronDown, Edit3, Trash2, Upload } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import api from "@/services/api";
import ExcelUpload from "@/components/attendance/ExcelUpload";
import { generateDTRPDF } from "@/services/pdfService";

interface AttRecord { id: number; user_id: number; date: string; am_in: string | null; am_out: string | null; pm_in: string | null; pm_out: string | null; total_hours: number; late_minutes: number; undertime_minutes: number; overtime_hours: number; status: string; remarks: string | null; user?: { first_name: string; last_name: string; employee_id: string; department: string }; }
interface Employee { id: number; first_name: string; last_name: string; employee_id: string; department: string; }
interface SummaryRow { user_id: number; total_days: number; total_hours: string; total_late: string; total_undertime: string; total_overtime: string; absences: number; user?: Employee; }
interface DTRData { user: { first_name: string; last_name: string; employee_id: string; department: string }; month: string; records: AttRecord[]; total_hours: number; total_undertime: number; }

export default function AttendancePage() {
  const [records, setRecords] = useState<AttRecord[]>([]);
  const [summaryData, setSummaryData] = useState<SummaryRow[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedEmployee, setSelectedEmployee] = useState<string>("");
  const [tab, setTab] = useState<"records" | "summary" | "analytics" | "dtr">("records");
  const [showManual, setShowManual] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [showExcelUpload, setShowExcelUpload] = useState(false);
  const [form, setForm] = useState({ user_id: "", date: new Date().toISOString().slice(0, 10), am_in: "08:00", am_out: "12:00", pm_in: "13:00", pm_out: "17:00", status: "Present", remarks: "" });
  // DTR state
  const [dtrEmployee, setDtrEmployee] = useState<string>("");
  const [dtrMonth, setDtrMonth] = useState(new Date().toISOString().slice(0, 7));
  const [dtrData, setDtrData] = useState<DTRData | null>(null);
  const dtrRef = useRef<HTMLDivElement>(null);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const p: {[k:string]: string} = { month };
      if (search) p.search = search;
      if (selectedEmployee) p.user_id = selectedEmployee;
      const res = await api.get("/attendance", { params: p });
      setRecords(res.data.data || []);
    } catch {}
    setLoading(false);
  }, [search, month, selectedEmployee]);

  const fetchSummary = useCallback(async () => {
    try { const res = await api.get("/attendance/summary", { params: { month, ...(selectedEmployee ? { user_id: selectedEmployee } : {}) } }); setSummaryData(res.data || []); } catch {}
  }, [month, selectedEmployee]);

  useEffect(() => { api.get("/attendance/employees").then(r => setEmployees(r.data || [])).catch(() => {}); }, []);
  useEffect(() => { if (tab === "records") fetchRecords(); else if (tab === "summary") fetchSummary(); }, [tab, fetchRecords, fetchSummary]);

  const handleManualSave = async () => {
    if (!form.user_id) return;
    setSaving(true);
    try {
      if (editingRecord) { await api.put(`/attendance/${editingRecord.id}`, form); }
      else { await api.post("/attendance", form); }
      setShowManual(false); setEditingRecord(null); fetchRecords();
    } catch {}
    setSaving(false);
  };

  const openEdit = (r: AttRecord) => {
    setEditingRecord(r);
    setForm({ user_id: String(r.user_id), date: r.date.slice(0, 10), am_in: r.am_in || "", am_out: r.am_out || "", pm_in: r.pm_in || "", pm_out: r.pm_out || "", status: r.status, remarks: r.remarks || "" });
    setShowManual(true);
  };

  const deleteRecord = async (id: number) => { await api.delete(`/attendance/${id}`); fetchRecords(); };

  const loadDTR = async () => {
    if (!dtrEmployee) return;
    try { const res = await api.get("/attendance/dtr", { params: { user_id: dtrEmployee, month: dtrMonth } }); setDtrData(res.data); } catch {}
  };

  useEffect(() => { if (tab === "dtr" && dtrEmployee) loadDTR(); }, [tab, dtrEmployee, dtrMonth]);

  const exportToPDF = async () => {
    if (!dtrData) return;
    try {
      await generateDTRPDF(dtrData, dtrMonth);
    } catch (error) {
      console.error('PDF export failed:', error);
      // Add notification here when we implement the notification system
    }
  };

  const printDTR = () => {
    const content = dtrRef.current;
    if (!content) return;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html><head><title>CS Form 48 - DTR</title><style>
      @page { size: A4 landscape; margin: 15mm; }
      body { font-family: 'Times New Roman', serif; font-size: 11px; margin: 0; padding: 0; color: #000; background: #fff; }
      .dtr-container { display: flex; gap: 20px; justify-content: center; width: 100%; }
      .dtr-form { 
        width: 380px; 
        font-family: 'Times New Roman', serif; 
        font-size: 11px; 
        color: #000;
        border: 2px solid #000;
        padding: 12px;
        page-break-inside: avoid;
        box-sizing: border-box;
      }
      table { width: 100%; border-collapse: collapse; font-size: 9px; margin-bottom: 8px; }
      th, td { border: 1px solid #000; padding: 2px; text-align: center; }
      th { font-weight: bold; background: #fff; }
      .total-row { font-weight: bold; background: #f8f8f8; }
      .weekend-row { background: #f5f5f5; }
      .cert { font-size: 9px; margin-top: 12px; text-align: center; line-height: 1.2; }
      .sig-line { border-top: 1px solid #000; margin: 20px 30px 2px 30px; }
      @media print { 
        body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .dtr-container { page-break-inside: avoid; }
      }
    </style></head><body>${content.innerHTML}</body></html>`);
    win.document.close();
    setTimeout(() => {
      win.print();
    }, 500);
  };

  const fmtTime = (t: string | null) => { if (!t) return ""; const [h, m] = t.split(":"); const hr = parseInt(h); return `${hr > 12 ? hr - 12 : hr}:${m} ${hr >= 12 ? "PM" : "AM"}`; };
  const fmtTimeShort = (t: string | null) => { if (!t) return ""; const [h, m] = t.split(":"); return `${h}:${m}`; };

  const getDaysInMonth = (monthStr: string) => { const [y, m] = monthStr.split("-").map(Number); return new Date(y, m, 0).getDate(); };

  const chartData = (() => {
    const grouped: {[k:string]: { present: number; absent: number; late: number }} = {};
    records.forEach(r => {
      const d = r.date.slice(5);
      if (!grouped[d]) grouped[d] = { present: 0, absent: 0, late: 0 };
      if (r.status === "Present") grouped[d].present++;
      else if (r.status === "Absent") grouped[d].absent++;
      else if (r.status === "Late") grouped[d].late++;
    });
    return Object.entries(grouped).slice(-14).map(([date, v]) => ({ date, ...v }));
  })();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3"><CalendarCheck className="text-blue-600" size={26} /> Attendance Monitoring</h2><p className="text-sm text-slate-400 mt-1">Daily Time Records & CS Form 48</p></div>
        <div className="flex gap-2">
          <button onClick={() => setShowExcelUpload(true)} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"><Upload size={16} /> Import Excel</button>
          <button onClick={() => { setEditingRecord(null); setForm({ user_id: "", date: new Date().toISOString().slice(0,10), am_in: "08:00", am_out: "12:00", pm_in: "13:00", pm_out: "17:00", status: "Present", remarks: "" }); setShowManual(true); }} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg transition-all"><Plus size={16} /> Manual Entry</button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
        <div className="flex bg-slate-100 dark:bg-slate-700 rounded-xl p-1">
          {(["records", "summary", "analytics", "dtr"] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t ? "bg-white dark:bg-slate-800 shadow-sm text-blue-600" : "text-slate-500"}`}>{t === "dtr" ? "Print DTR" : t.charAt(0).toUpperCase() + t.slice(1)}</button>)}
        </div>
        {tab !== "dtr" && <div className="flex gap-3 flex-1 flex-wrap">
          <div className="relative flex-1 min-w-[200px]"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search teacher..." className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-sm focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200" /></div>
          <div className="relative"><select value={selectedEmployee} onChange={e => setSelectedEmployee(e.target.value)} className="pl-4 pr-8 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-sm appearance-none text-slate-700 dark:text-slate-200"><option value="">All Teachers</option>{employees.map(e=><option key={e.id} value={e.id}>{e.last_name}, {e.first_name}</option>)}</select><ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" /></div>
          <input type="month" value={month} onChange={e => setMonth(e.target.value)} className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200" />
        </div>}
      </div>

      {/* RECORDS TAB */}
      {tab === "records" && (loading ? <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div> : (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">{["Teacher","Date","AM In","AM Out","PM In","PM Out","Hours","Late","UT","Status",""].map(h=><th key={h} className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase whitespace-nowrap">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">{records.length === 0 ? <tr><td colSpan={11} className="px-4 py-12 text-center text-slate-400">No records found</td></tr> : records.map(r=>(
            <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
              <td className="px-3 py-2.5"><p className="font-medium text-slate-700 dark:text-slate-200">{r.user?.first_name} {r.user?.last_name}</p><p className="text-[10px] text-slate-400">{r.user?.department}</p></td>
              <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">{r.date.slice(0,10)}</td>
              <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 font-mono text-xs">{fmtTimeShort(r.am_in) || "—"}</td>
              <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 font-mono text-xs">{fmtTimeShort(r.am_out) || "—"}</td>
              <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 font-mono text-xs">{fmtTimeShort(r.pm_in) || "—"}</td>
              <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 font-mono text-xs">{fmtTimeShort(r.pm_out) || "—"}</td>
              <td className="px-3 py-2.5 font-medium text-slate-700 dark:text-slate-200">{r.total_hours}h</td>
              <td className="px-3 py-2.5">{Number(r.late_minutes) > 0 ? <span className="text-xs text-red-500 font-medium">{r.late_minutes}m</span> : <span className="text-xs text-green-500">0</span>}</td>
              <td className="px-3 py-2.5">{Number(r.undertime_minutes) > 0 ? <span className="text-xs text-amber-500 font-medium">{r.undertime_minutes}m</span> : "—"}</td>
              <td className="px-3 py-2.5"><span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${r.status==="Present"?"bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400":r.status==="Late"?"bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400":"bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400"}`}>{r.status}</span></td>
              <td className="px-3 py-2.5"><div className="flex gap-1"><button onClick={() => openEdit(r)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700"><Edit3 size={13} className="text-slate-400" /></button><button onClick={() => deleteRecord(r.id)} className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20"><Trash2 size={13} className="text-red-400" /></button></div></td>
            </tr>
          ))}</tbody></table></div>
        </div>
      ))}

      {/* SUMMARY TAB */}
      {tab === "summary" && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-slate-50 dark:bg-slate-700/50 border-b">{["Teacher","Days","Total Hours","Late (min)","Undertime (min)","OT (h)","Absences"].map(h=><th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">{summaryData.map(s=>(
            <tr key={s.user_id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
              <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">{s.user?.first_name} {s.user?.last_name} <span className="text-xs text-slate-400 ml-1">{s.user?.department}</span></td>
              <td className="px-4 py-3">{s.total_days}</td><td className="px-4 py-3 font-medium">{Number(s.total_hours).toFixed(1)}h</td>
              <td className="px-4 py-3">{Number(s.total_late).toFixed(0)}</td><td className="px-4 py-3">{Number(s.total_undertime).toFixed(0)}</td>
              <td className="px-4 py-3">{Number(s.total_overtime).toFixed(1)}h</td>
              <td className="px-4 py-3"><span className={Number(s.absences) > 0 ? "text-red-500 font-medium" : ""}>{s.absences}</span></td>
            </tr>
          ))}</tbody></table></div>
        </div>
      )}

      {/* ANALYTICS TAB */}
      {tab === "analytics" && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold text-slate-800 dark:text-white mb-6">Attendance Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData}>
              <defs><linearGradient id="pG" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/><stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="date" tick={{fontSize:11,fill:"#94a3b8"}} /><YAxis tick={{fontSize:11,fill:"#94a3b8"}} />
              <Tooltip contentStyle={{background:"#1e293b",border:"none",borderRadius:12,color:"#fff",fontSize:12}} />
              <Area type="monotone" dataKey="present" stroke="#3b82f6" fill="url(#pG)" strokeWidth={2} />
              <Area type="monotone" dataKey="late" stroke="#f59e0b" fill="transparent" strokeWidth={2} />
              <Area type="monotone" dataKey="absent" stroke="#ef4444" fill="transparent" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
          <div className="flex gap-6 mt-4">{[["Present","#3b82f6"],["Late","#f59e0b"],["Absent","#ef4444"]].map(([l,c])=><div key={l} className="flex items-center gap-2"><div className="w-3 h-3 rounded-full" style={{background:c as string}} /><span className="text-xs text-slate-500">{l}</span></div>)}</div>
        </div>
      )}

      {/* DTR PRINT TAB */}
      {tab === "dtr" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row gap-4 items-end">
            <div className="flex-1"><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Select Teacher</label><select value={dtrEmployee} onChange={e => setDtrEmployee(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200"><option value="">Choose a teacher...</option>{employees.map(e=><option key={e.id} value={e.id}>{e.last_name}, {e.first_name} — {e.employee_id}</option>)}</select></div>
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Month</label><input type="month" value={dtrMonth} onChange={e => setDtrMonth(e.target.value)} className="px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200" /></div>
            <button onClick={loadDTR} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg transition-all">Generate DTR</button>
            {dtrData && (
              <div className="flex gap-2">
                <button onClick={printDTR} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"><Printer size={16} /> Print</button>
                <button onClick={exportToPDF} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-green-600 to-emerald-600 hover:shadow-lg transition-all"><Download size={16} /> Export PDF</button>
              </div>
            )}
          </div>

          {dtrData && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 overflow-x-auto">
              <div ref={dtrRef}>
                {/* Two identical DTR forms side by side */}
                <div className="dtr-container" style={{ display: "flex", gap: "20px", justifyContent: "center" }}>
                  {[1, 2].map((formNum) => (
                    <div key={formNum} className="dtr-form" style={{ 
                      width: "380px", 
                      fontFamily: "'Times New Roman', serif", 
                      fontSize: "11px", 
                      color: "#000",
                      border: "2px solid #000",
                      padding: "12px"
                    }}>
                      {/* Header */}
                      <div style={{ textAlign: "center", marginBottom: "8px" }}>
                        <p style={{ fontSize: "10px", margin: "0", fontWeight: "normal" }}>Civil Service Form No. 48</p>
                        <div style={{ margin: "4px 0", fontSize: "8px", textAlign: "center" }}>-----o0o-----</div>
                        <h4 style={{ fontSize: "13px", fontWeight: "bold", margin: "4px 0", letterSpacing: "1px" }}>DAILY TIME RECORD</h4>
                      </div>

                      {/* Name */}
                      <div style={{ 
                        textAlign: "center", 
                        fontSize: "14px", 
                        fontWeight: "bold", 
                        borderBottom: "2px solid #000", 
                        padding: "6px 0", 
                        margin: "8px 20px 4px 20px",
                        textTransform: "uppercase"
                      }}>
                        {dtrData.user.first_name} {dtrData.user.last_name}
                      </div>
                      <p style={{ textAlign: "center", fontSize: "9px", margin: "2px 0 8px 0", fontStyle: "italic" }}>(Name)</p>

                      {/* Month and Official Hours */}
                      <div style={{ marginBottom: "8px" }}>
                        <p style={{ fontSize: "10px", margin: "2px 0" }}>
                          For the month of: <strong>{new Date(dtrMonth + "-01").toLocaleString("en-US", { month: "long", year: "numeric" })}</strong>
                        </p>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "9px", margin: "4px 0" }}>
                          <div>
                            <span>Official hours for arrival and departure:</span>
                            <div style={{ marginLeft: "10px" }}>Regular days</div>
                            <div style={{ marginLeft: "10px" }}>Saturdays</div>
                          </div>
                        </div>
                      </div>

                      {/* Main Table */}
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "9px", marginBottom: "8px" }}>
                        <thead>
                          <tr>
                            <th rowSpan={2} style={{ 
                              border: "1px solid #000", 
                              padding: "4px 2px", 
                              width: "25px",
                              fontSize: "8px",
                              fontWeight: "bold"
                            }}>Day</th>
                            <th colSpan={2} style={{ 
                              border: "1px solid #000", 
                              padding: "2px", 
                              fontSize: "9px",
                              fontWeight: "bold"
                            }}>A.M.</th>
                            <th colSpan={2} style={{ 
                              border: "1px solid #000", 
                              padding: "2px", 
                              fontSize: "9px",
                              fontWeight: "bold"
                            }}>P.M.</th>
                            <th colSpan={2} style={{ 
                              border: "1px solid #000", 
                              padding: "2px", 
                              fontSize: "8px",
                              fontWeight: "bold"
                            }}>UNDERTIME</th>
                          </tr>
                          <tr>
                            <th style={{ border: "1px solid #000", padding: "2px", fontSize: "7px", width: "50px" }}>Arrival</th>
                            <th style={{ border: "1px solid #000", padding: "2px", fontSize: "7px", width: "50px" }}>Departure</th>
                            <th style={{ border: "1px solid #000", padding: "2px", fontSize: "7px", width: "50px" }}>Arrival</th>
                            <th style={{ border: "1px solid #000", padding: "2px", fontSize: "7px", width: "50px" }}>Departure</th>
                            <th style={{ border: "1px solid #000", padding: "2px", fontSize: "7px", width: "30px" }}>Hours</th>
                            <th style={{ border: "1px solid #000", padding: "2px", fontSize: "7px", width: "30px" }}>Minutes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Array.from({ length: getDaysInMonth(dtrMonth) }, (_, i) => {
                            const day = i + 1;
                            const dateStr = `${dtrMonth}-${String(day).padStart(2, "0")}`;
                            const rec = dtrData.records.find((r: AttRecord) => r.date.slice(0, 10) === dateStr);
                            const dayOfWeek = new Date(dateStr).getDay();
                            const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
                            
                            return (
                              <tr key={day} style={{ 
                                background: isWeekend ? "#f5f5f5" : "transparent",
                                height: "18px"
                              }}>
                                <td style={{ 
                                  border: "1px solid #000", 
                                  padding: "1px 3px", 
                                  textAlign: "center", 
                                  fontWeight: "bold",
                                  fontSize: "9px"
                                }}>{day}</td>
                                <td style={{ 
                                  border: "1px solid #000", 
                                  padding: "1px 2px", 
                                  textAlign: "center", 
                                  fontSize: "8px"
                                }}>{rec ? fmtTime(rec.am_in) : ""}</td>
                                <td style={{ 
                                  border: "1px solid #000", 
                                  padding: "1px 2px", 
                                  textAlign: "center", 
                                  fontSize: "8px"
                                }}>{rec ? fmtTime(rec.am_out) : ""}</td>
                                <td style={{ 
                                  border: "1px solid #000", 
                                  padding: "1px 2px", 
                                  textAlign: "center", 
                                  fontSize: "8px"
                                }}>{rec ? fmtTime(rec.pm_in) : ""}</td>
                                <td style={{ 
                                  border: "1px solid #000", 
                                  padding: "1px 2px", 
                                  textAlign: "center", 
                                  fontSize: "8px"
                                }}>{rec ? fmtTime(rec.pm_out) : ""}</td>
                                <td style={{ 
                                  border: "1px solid #000", 
                                  padding: "1px 2px", 
                                  textAlign: "center", 
                                  fontSize: "8px"
                                }}>{rec && Number(rec.undertime_minutes) > 0 ? Math.floor(Number(rec.undertime_minutes) / 60) : ""}</td>
                                <td style={{ 
                                  border: "1px solid #000", 
                                  padding: "1px 2px", 
                                  textAlign: "center", 
                                  fontSize: "8px"
                                }}>{rec && Number(rec.undertime_minutes) > 0 ? Number(rec.undertime_minutes) % 60 : ""}</td>
                              </tr>
                            );
                          })}
                          
                          {/* Total Row */}
                          <tr style={{ fontWeight: "bold", background: "#f8f8f8" }}>
                            <td colSpan={5} style={{ 
                              border: "1px solid #000", 
                              padding: "3px", 
                              textAlign: "right", 
                              fontSize: "9px",
                              fontWeight: "bold"
                            }}>TOTAL</td>
                            <td style={{ 
                              border: "1px solid #000", 
                              padding: "3px", 
                              textAlign: "center",
                              fontSize: "9px",
                              fontWeight: "bold"
                            }}>{Math.floor(dtrData.total_undertime / 60)}</td>
                            <td style={{ 
                              border: "1px solid #000", 
                              padding: "3px", 
                              textAlign: "center",
                              fontSize: "9px", 
                              fontWeight: "bold"
                            }}>{dtrData.total_undertime % 60}</td>
                          </tr>
                        </tbody>
                      </table>

                      {/* Certification */}
                      <div style={{ marginTop: "12px", fontSize: "9px" }}>
                        <p style={{ textAlign: "center", margin: "4px 0", lineHeight: "1.2" }}>
                          I certify on my honor that the above is a true and correct report of the hours of work performed, 
                          record of which was made daily at the time of arrival and departure from office.
                        </p>
                        
                        <div style={{ 
                          borderTop: "1px solid #000", 
                          margin: "20px 30px 2px 30px", 
                          textAlign: "center" 
                        }} />
                        <p style={{ textAlign: "center", fontSize: "8px", margin: "2px 0 12px 0" }}>Signature</p>
                        
                        <p style={{ textAlign: "center", margin: "4px 0", lineHeight: "1.2" }}>
                          Verified as to the prescribed office hours.
                        </p>
                        
                        <div style={{ 
                          borderTop: "1px solid #000", 
                          margin: "20px 30px 2px 30px", 
                          textAlign: "center" 
                        }} />
                        <p style={{ textAlign: "center", fontSize: "8px", margin: "2px 0" }}>In Charge</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Manual Entry / Edit Modal */}
      {showManual && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => { setShowManual(false); setEditingRecord(null); }}><div className="absolute inset-0 bg-black/40 backdrop-blur-sm" /><div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-700" onClick={e => e.stopPropagation()}>
        <button onClick={() => { setShowManual(false); setEditingRecord(null); }} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><X size={16} className="text-slate-400" /></button>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-6">{editingRecord ? "Edit Attendance" : "Manual Attendance Entry"}</h2>
        <div className="space-y-4">
          {!editingRecord && <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Teacher</label><select value={form.user_id} onChange={e => setForm({...form, user_id: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200"><option value="">Select</option>{employees.map(e=><option key={e.id} value={e.id}>{e.last_name}, {e.first_name}</option>)}</select></div>}
          <div className="grid grid-cols-2 gap-4">
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Date</label><input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200" /></div>
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Status</label><select value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200"><option>Present</option><option>Late</option><option>Absent</option><option>Half-day</option><option>On Leave</option></select></div>
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider pt-1">Morning (AM)</p>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">AM In</label><input type="time" value={form.am_in} onChange={e => setForm({...form, am_in: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200" /></div>
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">AM Out</label><input type="time" value={form.am_out} onChange={e => setForm({...form, am_out: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200" /></div>
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider pt-1">Afternoon (PM)</p>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">PM In</label><input type="time" value={form.pm_in} onChange={e => setForm({...form, pm_in: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200" /></div>
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">PM Out</label><input type="time" value={form.pm_out} onChange={e => setForm({...form, pm_out: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200" /></div>
          </div>
          <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Remarks</label><input value={form.remarks} onChange={e => setForm({...form, remarks: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200" placeholder="Optional" /></div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100 dark:border-slate-700">
          <button onClick={() => { setShowManual(false); setEditingRecord(null); }} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">Cancel</button>
          <button onClick={handleManualSave} disabled={saving} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg disabled:opacity-50 flex items-center gap-2">{saving && <Loader2 size={16} className="animate-spin" />}{editingRecord ? "Update" : "Save"}</button>
        </div>
      </div></div>)}

      {/* Excel Upload Modal */}
      {showExcelUpload && (
        <ExcelUpload
          onClose={() => setShowExcelUpload(false)}
          onSuccess={() => {
            fetchRecords();
            if (tab === "summary") fetchSummary();
          }}
        />
      )}
    </div>
  );
}
