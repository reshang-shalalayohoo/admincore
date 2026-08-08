"use client";

import { useEffect, useState } from "react";
import {
  Users, CalendarOff, ClipboardList, FolderOpen,
  TrendingUp, TrendingDown, ArrowRight, Bell,
  CalendarDays, FileUp, AlertTriangle, Activity,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import {
  AreaChart, Area, PieChart, Pie, Cell,
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from "recharts";
import api from "@/services/api";
import { dashboardService } from "@/services/dashboardService";

interface DashboardData {
  stats: {
    total_employees: number;
    pending_leaves: number;
    pending_accounts: number;
    total_documents: number;
    total_announcements: number;
    present_today: number;
    absent_today: number;
    late_today: number;
    total_attendance_records: number;
    recent_uploads: number;
  };
  monthly_stats: {
    month: string;
    total_records: number;
    total_present: number;
    total_absent: number;
    total_late: number;
    total_hours: number;
    total_late_minutes: number;
    total_undertime_minutes: number;
    avg_hours_per_day: number;
    attendance_rate: number;
  };
  employee_status: { name: string; value: number }[];
  leave_breakdown: { name: string; value: number }[];
  attendance_trend: { date: string; day: string; present: number; absent: number; late: number }[];
  doc_allocation: { name: string; count: number }[];
  recent_activities: { name: string; action: string; module: string; time: string; status: string }[];
  recent_announcements: { id: number; title: string; category: string; status: string; created_at: string; author: string }[];
  upcoming_events: { id: number; title: string; event_date: string; category: string }[];
}

const PIE_COLORS = ["#3b82f6", "#f59e0b", "#6b7280"];
const BAR_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  useEffect(() => {
    loadDashboardData();
    
    // Set up periodic refresh for attendance data
    const interval = setInterval(() => {
      refreshAttendanceData();
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const dashboardData = await dashboardService.getCachedStats();
      setData(dashboardData);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshAttendanceData = async () => {
    try {
      const attendanceSummary = await dashboardService.refreshAttendanceStats();
      if (data) {
        setData(prev => prev ? {
          ...prev,
          stats: {
            ...prev.stats,
            present_today: attendanceSummary.today.present,
            absent_today: attendanceSummary.today.absent,
            late_today: attendanceSummary.today.late,
          }
        } : null);
      }
    } catch (error) {
      console.error('Failed to refresh attendance data:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400">
        Failed to load dashboard data. Make sure the backend is running.
      </div>
    );
  }

  const statCards = [
    { label: "Total Teachers",     value: data.stats.total_employees,         icon: Users,         color: "bg-blue-500",   light: "bg-blue-50 dark:bg-blue-900/20",   text: "text-blue-600",   trend: "up",   href: "/employees"   },
    { label: "Present Today",      value: data.stats.present_today,           icon: CalendarDays,  color: "bg-green-500",  light: "bg-green-50 dark:bg-green-900/20", text: "text-green-600",  trend: "up",   href: "/attendance"  },
    { label: "Absent Today",       value: data.stats.absent_today,            icon: CalendarOff,   color: "bg-red-500",    light: "bg-red-50 dark:bg-red-900/20",     text: "text-red-600",    trend: "down", href: "/attendance"  },
    { label: "Late Today",         value: data.stats.late_today,              icon: AlertTriangle, color: "bg-amber-500",  light: "bg-amber-50 dark:bg-amber-900/20", text: "text-amber-600",  trend: "down", href: "/attendance"  },
    { label: "Total DTR Records",  value: data.stats.total_attendance_records,icon: ClipboardList, color: "bg-purple-500", light: "bg-purple-50 dark:bg-purple-900/20",text: "text-purple-600", trend: "up",   href: "/attendance"  },
    { label: "Pending Leaves",     value: data.stats.pending_leaves,          icon: FileUp,        color: "bg-orange-500", light: "bg-orange-50 dark:bg-orange-900/20",text: "text-orange-600", trend: "down", href: "/leave"       },
    { label: "Pending Accounts",   value: data.stats.pending_accounts,        icon: Users,         color: "bg-violet-500", light: "bg-violet-50 dark:bg-violet-900/20",text: "text-violet-600", trend: "down", href: "/accounts"    },
    { label: "Recent Uploads",     value: data.stats.recent_uploads,           icon: FolderOpen,    color: "bg-cyan-500",   light: "bg-cyan-50 dark:bg-cyan-900/20",   text: "text-cyan-600",   trend: "up",   href: "/documents"   },
  ];

  // Use real doc allocation from API
  const docAllocation = data.doc_allocation?.length > 0 ? data.doc_allocation : [
    { name: "General", count: 0 },
  ];

  return (
    <div className="space-y-6 max-w-full">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white">
            Good morning, Administrator! 👋
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Here&apos;s your organization overview for today.
            <span className="ml-2 text-xs">Last updated: {lastUpdated.toLocaleTimeString()}</span>
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={loadDashboardData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
            Refresh
          </button>
          <Link href="/announcements" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
            New Announcement
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, light, trend, href }) => (
          <Link key={label} href={href} className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 hover:border-blue-500/50 dark:hover:border-blue-500/50 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 cursor-pointer block">
            <div className="flex items-start justify-between mb-4">
              <div className={`w-11 h-11 ${light} rounded-xl flex items-center justify-center`}>
                <div className={`w-6 h-6 ${color} rounded-lg flex items-center justify-center`}>
                  <Icon className="w-3.5 h-3.5 text-white" />
                </div>
              </div>
              <span className={`flex items-center gap-1 text-xs font-semibold ${trend === "up" ? "text-green-600" : "text-red-500"}`}>
                {trend === "up" ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              </span>
            </div>
            <div className="text-3xl font-bold text-slate-800 dark:text-white mb-1">{value}</div>
            <span className="text-sm text-slate-400">{label}</span>
          </Link>
        ))}
      </div>

      {/* Monthly Summary */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700">
        <h3 className="font-bold text-slate-800 dark:text-white mb-4">Monthly Attendance Summary - {data.monthly_stats.month}</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{data.monthly_stats.total_records}</div>
            <div className="text-xs text-slate-500">Total Records</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{data.monthly_stats.total_present}</div>
            <div className="text-xs text-slate-500">Present</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{data.monthly_stats.total_absent}</div>
            <div className="text-xs text-slate-500">Absent</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-amber-600">{data.monthly_stats.total_late}</div>
            <div className="text-xs text-slate-500">Late</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">{data.monthly_stats.total_hours}h</div>
            <div className="text-xs text-slate-500">Total Hours</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-indigo-600">{data.monthly_stats.attendance_rate}%</div>
            <div className="text-xs text-slate-500">Attendance Rate</div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Attendance Trend Area Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white">Attendance Trend</h3>
              <p className="text-xs text-slate-400 mt-0.5">Past 7 days</p>
            </div>
            <Activity size={18} className="text-slate-400" />
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data.attendance_trend}>
              <defs>
                <linearGradient id="presentGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#94a3b8" }} />
              <YAxis tick={{ fontSize: 12, fill: "#94a3b8" }} />
              <Tooltip contentStyle={{ background: "#1e293b", border: "none", borderRadius: 12, color: "#fff", fontSize: 12 }} />
              <Area type="monotone" dataKey="present" stroke="#3b82f6" fill="url(#presentGrad)" strokeWidth={2} />
              <Area type="monotone" dataKey="late" stroke="#f59e0b" fill="transparent" strokeWidth={2} strokeDasharray="5 5" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Employee Status Pie Chart */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold text-slate-800 dark:text-white mb-6">Employee Status</h3>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={data.employee_status} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                {data.employee_status.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: "#1e293b", border: "none", borderRadius: 12, color: "#fff", fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-5 mt-4">
            {data.employee_status.map((s, i) => (
              <div key={s.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                <span className="text-xs text-slate-500">{s.name} ({s.value})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Second Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Document Allocation Bar Chart */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold text-slate-800 dark:text-white mb-6">Document Allocation</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={docAllocation}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <Tooltip contentStyle={{ background: "#1e293b", border: "none", borderRadius: 12, color: "#fff", fontSize: 12 }} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {docAllocation.map((_, i) => (
                  <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Activities */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-bold text-slate-800 dark:text-white">Recent Activities</h3>
            <button className="text-xs text-blue-600 font-medium hover:underline">View all</button>
          </div>
          <div className="space-y-3">
            {Array.isArray(data.recent_activities) && data.recent_activities.map((act, i) => (
              <div key={i} className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {act.name.split(" ").map(w => w[0]).join("").slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">{act.name}</p>
                  <p className="text-xs text-slate-400">{act.action} · {act.module}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs text-slate-400">{act.time}</span>
                  <div className={`w-2 h-2 rounded-full ${
                    act.status === "success" ? "bg-green-500" : 
                    act.status === "warning" ? "bg-amber-500" :
                    act.status === "error" ? "bg-red-500" : "bg-blue-500"
                  }`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Third Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Upcoming Events */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-bold text-slate-800 dark:text-white">Upcoming Events</h3>
            <CalendarDays size={18} className="text-slate-400" />
          </div>
          {data.upcoming_events.length > 0 ? (
            <div className="space-y-3">
              {data.upcoming_events.map((ev) => (
                <div key={ev.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/50 border border-slate-100 dark:border-slate-600">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">{ev.title}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 font-medium">{ev.category}</span>
                    <span className="text-xs text-slate-400">{new Date(ev.event_date).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 text-center py-8">No upcoming events.</p>
          )}
        </div>

        {/* Notifications */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-bold text-slate-800 dark:text-white">Notifications</h3>
            <div className="relative">
              <Bell size={18} className="text-slate-400" />
              <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-slate-800" />
            </div>
          </div>
          <div className="space-y-3">
            {data.stats.pending_accounts > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800">
                <p className="text-sm font-medium text-amber-700 dark:text-amber-400">{data.stats.pending_accounts} account(s) pending approval</p>
                <Link href="/employees" className="text-xs text-amber-600 hover:underline mt-1 inline-block">Review now →</Link>
              </div>
            )}
            {data.stats.pending_leaves > 0 && (
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800">
                <p className="text-sm font-medium text-blue-700 dark:text-blue-400">{data.stats.pending_leaves} leave request(s) pending</p>
                <Link href="/leave" className="text-xs text-blue-600 hover:underline mt-1 inline-block">Review now →</Link>
              </div>
            )}
            {data.stats.absent_today > 0 && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800">
                <p className="text-sm font-medium text-red-700 dark:text-red-400">{data.stats.absent_today} teacher(s) absent today</p>
                <Link href="/attendance" className="text-xs text-red-600 hover:underline mt-1 inline-block">View attendance →</Link>
              </div>
            )}
            {data.stats.late_today > 0 && (
              <div className="p-3 rounded-xl bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-800">
                <p className="text-sm font-medium text-orange-700 dark:text-orange-400">{data.stats.late_today} teacher(s) late today</p>
                <Link href="/attendance" className="text-xs text-orange-600 hover:underline mt-1 inline-block">View details →</Link>
              </div>
            )}
            {data.recent_announcements.filter(a => a.status === "Draft").length > 0 && (
              <div className="p-3 rounded-xl bg-violet-50 dark:bg-violet-900/20 border border-violet-100 dark:border-violet-800">
                <p className="text-sm font-medium text-violet-700 dark:text-violet-400">{data.recent_announcements.filter(a => a.status === "Draft").length} draft announcement(s)</p>
                <Link href="/announcements" className="text-xs text-violet-600 hover:underline mt-1 inline-block">Publish now →</Link>
              </div>
            )}
            {/* Show success message if no critical notifications */}
            {data.stats.pending_accounts === 0 && data.stats.pending_leaves === 0 && data.stats.absent_today === 0 && data.stats.late_today === 0 && (
              <div className="p-3 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800">
                <p className="text-sm font-medium text-green-700 dark:text-green-400">All systems running smoothly</p>
                <p className="text-xs text-green-600 mt-0.5">No pending issues to review</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Announcements */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-bold text-slate-800 dark:text-white">Recent Announcements</h3>
            <Link href="/announcements" className="text-xs text-blue-600 font-medium hover:underline flex items-center gap-1">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          <div className="space-y-3">
            {data.recent_announcements.length > 0 ? data.recent_announcements.slice(0, 4).map((ann) => (
              <div key={ann.id} className="p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">{ann.title}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                    ann.status === "Published" ? "bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400" :
                    ann.status === "Draft" ? "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400" :
                    "bg-amber-50 text-amber-600 dark:bg-amber-900/30"
                  }`}>{ann.status}</span>
                  <span className="text-[10px] text-slate-400">{ann.category}</span>
                  <span className="text-[10px] text-slate-400">by {ann.author}</span>
                </div>
              </div>
            )) : (
              <p className="text-sm text-slate-400 text-center py-8">No announcements yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
