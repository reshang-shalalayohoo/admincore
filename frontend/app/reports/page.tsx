"use client";

import { useState, useEffect } from "react";
import { BarChart3, FileText, Download, Clock, Users, TrendingUp, AlertTriangle, RefreshCw, ChevronDown, Calendar } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line, AreaChart, Area } from "recharts";
import api from "@/services/api";

interface Employee { id: number; first_name: string; last_name: string; employee_id: string; department: string; }

type ReportType = "monthly" | "teacher" | "late" | "undertime" | "stats";

export default function ReportsPage() {
  const [activeReport, setActiveReport] = useState<ReportType>("monthly");
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    api.get("/attendance/employees").then(r => setEmployees(r.data || [])).catch(() => {});
  }, []);

  const fetchReport = async () => {
    setLoading(true);
    setData(null);
    try {
      const params: Record<string, string> = { month };
      if (selectedEmployee) params.user_id = selectedEmployee;
      const endpoint =
        activeReport === "monthly" ? "/reports/monthly-attendance" :
        activeReport === "teacher" ? "/reports/teacher-summary" :
        activeReport === "late" ? "/reports/late-arrivals" :
        activeReport === "undertime" ? "/reports/undertime" :
        "/reports/attendance-statistics";
      const res = await api.get(endpoint, { params });
      setData(res.data);
    } catch {
      setData({ error: "Failed to load report. Ensure the backend is running." });
    }
    setLoading(false);
  };

  const exportCSV = () => {
    if (!data) return;
    const rows = Array.isArray(data) ? data : (data.data as unknown[] || [data]);
    if (!rows.length) return;
    const headers = Object.keys(rows[0] as object);
    const csv = [headers.join(","), ...rows.map((r: unknown) => headers.map(h => JSON.stringify((r as Record<string, unknown>)[h] ?? "")).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${activeReport}-${month}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const REPORTS = [
    { key: "monthly" as ReportType, label: "Monthly Attendance", icon: Calendar, desc: "Full monthly attendance records for all or selected teachers" },
    { key: "teacher" as ReportType, label: "Teacher Summary", icon: Users, desc: "Per-teacher attendance summary with totals and statistics" },
    { key: "late" as ReportType, label: "Late Arrivals", icon: Clock, desc: "Teachers who arrived late with minutes and frequency" },
    { key: "undertime" as ReportType, label: "Undertime Report", icon: AlertTriangle, desc: "Undertime records with computation details" },
    { key: "stats" as ReportType, label: "Statistics Overview", icon: TrendingUp, desc: "Aggregate attendance statistics and trends" },
  ];

  const renderData = () => {
    if (!data) return null;
    if ((data as Record<string, string>).error) return (
      <div className="p-6 text-center text-red-500">{(data as Record<string, string>).error}</div>
    );

    // Try to render table from array
    const rows = Array.isArray(data) ? data : ((data as Record<string, unknown>).data as unknown[] || null);
    if (rows && rows.length > 0) {
      const headers = Object.keys(rows[0] as object).filter(k => !["id"].includes(k));
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">
                {headers.map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase whitespace-nowrap">
                    {h.replace(/_/g, " ")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {(rows as Record<string, unknown>[]).map((row, i) => (
                <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                  {headers.map(h => (
                    <td key={h} className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                      {String(row[h] ?? "—")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    // Render stats object
    const stats = data as Record<string, unknown>;
    const statEntries = Object.entries(stats).filter(([, v]) => typeof v === "number" || typeof v === "string");
    if (statEntries.length > 0) {
      return (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-6">
          {statEntries.map(([k, v]) => (
            <div key={k} className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4">
              <p className="text-xs text-slate-400 uppercase font-semibold mb-1">{k.replace(/_/g, " ")}</p>
              <p className="text-xl font-bold text-slate-800 dark:text-white">{String(v)}</p>
            </div>
          ))}
        </div>
      );
    }

    return <div className="p-6 text-center text-slate-400">No data to display.</div>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
            <BarChart3 className="text-blue-600" size={26} /> Reports
          </h2>
          <p className="text-sm text-slate-400 mt-1">Generate attendance reports and analytics.</p>
        </div>
      </div>

      {/* Report Type Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {REPORTS.map(({ key, label, icon: Icon, desc }) => (
          <button
            key={key}
            onClick={() => { setActiveReport(key); setData(null); }}
            className={`flex flex-col items-start p-4 rounded-2xl border text-left transition-all ${
              activeReport === key
                ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-blue-300"
            }`}
          >
            <Icon size={20} className={activeReport === key ? "text-blue-600 mb-2" : "text-slate-400 mb-2"} />
            <p className={`text-sm font-semibold ${activeReport === key ? "text-blue-700 dark:text-blue-400" : "text-slate-700 dark:text-slate-200"}`}>{label}</p>
            <p className="text-xs text-slate-400 mt-1 leading-tight">{desc}</p>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700">
        <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2">
          <FileText size={15} /> Report Filters
        </h3>
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Month</label>
            <input
              type="month"
              value={month}
              onChange={e => setMonth(e.target.value)}
              className="px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>
          {(activeReport === "monthly" || activeReport === "teacher" || activeReport === "late" || activeReport === "undertime") && (
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Teacher (Optional)</label>
              <div className="relative">
                <select
                  value={selectedEmployee}
                  onChange={e => setSelectedEmployee(e.target.value)}
                  className="pl-4 pr-8 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200 appearance-none focus:outline-none focus:border-blue-500"
                >
                  <option value="">All Teachers</option>
                  {employees.map(e => (
                    <option key={e.id} value={e.id}>{e.last_name}, {e.first_name}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>
          )}
          <button
            onClick={fetchReport}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg transition-all disabled:opacity-60"
          >
            {loading ? <RefreshCw size={15} className="animate-spin" /> : <BarChart3 size={15} />}
            Generate Report
          </button>
          {data && (
            <button
              onClick={exportCSV}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
            >
              <Download size={15} /> Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {loading && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
        </div>
      )}

      {!loading && data && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700">
            <h3 className="font-bold text-slate-800 dark:text-white">
              {REPORTS.find(r => r.key === activeReport)?.label} — {month}
            </h3>
            <span className="text-xs text-slate-400">
              {Array.isArray(data) ? `${(data as unknown[]).length} records` : ((data as Record<string, unknown>).data as unknown[] | undefined)?.length ? `${((data as Record<string, unknown>).data as unknown[]).length} records` : ""}
            </span>
          </div>
          {renderData()}
        </div>
      )}

      {!loading && !data && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 py-20 text-center">
          <BarChart3 size={40} className="text-slate-200 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400 text-sm">Select a report type and click <strong>Generate Report</strong> to view data.</p>
        </div>
      )}
    </div>
  );
}