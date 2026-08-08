"use client";

import { usePathname, useRouter } from "next/navigation";
import { Bell, Search, Moon, Sun, User, Settings, LogOut } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useTheme } from "@/components/providers/ThemeProvider";
import { authService } from "@/services/auth.service";
import api from "@/services/api";

const titles: Record<string, string> = {
  "/dashboard":     "Dashboard",
  "/employees":     "Employee Records",
  "/attendance":    "Attendance Monitoring",
  "/payroll":       "Payroll Management",
  "/leave":         "Leave Management",
  "/financial":     "Financial Management",
  "/documents":     "Documents",
  "/announcements": "Announcements",
  "/accounts":      "Manage Accounts",
  "/profile":       "My Profile",
  "/settings":      "Settings",
  "/reports":       "Reports & Analytics",
};

interface Notification {
  title: string;
  desc: string;
  time: string;
  dot: string;
}

export default function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [user, setUser] = useState<{ first_name: string; last_name: string; role: string; profile_photo: string | null } | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const title = titles[pathname] ?? "AdminCore";

  useEffect(() => {
    api.get("/profile").then(r => setUser(r.data)).catch(() => {});
    
    // Build notifications from recent activities
    api.get("/dashboard/stats").then(r => {
      const notifs: Notification[] = [];
      const acts = r.data.recent_activities || [];
      acts.slice(0, 4).forEach((a: { name: string; action: string; module: string; time: string }) => {
        notifs.push({
          title: a.action,
          desc: `${a.name} — ${a.module}`,
          time: a.time,
          dot: a.module === "Leave" ? "bg-green-500" : a.module === "Attendance" ? "bg-blue-500" : "bg-violet-500",
        });
      });
      setNotifications(notifs);
    }).catch(() => {});
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      localStorage.removeItem("auth_token");
    }
    router.push("/");
  };

  const initials = user ? `${user.first_name[0]}${user.last_name[0]}` : "AD";
  const profilePhoto = user?.profile_photo 
    ? `http://127.0.0.1:8000/storage/${user.profile_photo}` 
    : null;

  return (
    <header className="h-16 flex items-center justify-between px-6 border-b border-slate-100 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm sticky top-0 z-40">
      {/* Page Title */}
      <div>
        <h1 className="text-lg font-bold text-slate-800 dark:text-white">{title}</h1>
        <p className="text-xs text-slate-400 hidden sm:block">
          {new Date().toLocaleDateString("en-PH", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
        </p>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2">
        {/* Search */}
        <div className="hidden md:flex items-center gap-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 w-56 group focus-within:border-blue-400 transition-colors">
          <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <input
            placeholder="Quick search..."
            className="bg-transparent text-sm text-slate-700 dark:text-slate-200 placeholder-slate-400 outline-none w-full"
          />
        </div>

        {/* Switch Theme Toggle Icon only */}
        <button
          onClick={toggleTheme}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-200"
          title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
        >
          {theme === "dark" ? <Sun size={18} className="text-yellow-400 animate-pulse-glow" /> : <Moon size={18} />}
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            className="relative w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Bell size={18} />
            {notifications.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-slate-900" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700 py-2 z-50 animate-fade-in-up">
              <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-700">
                <p className="font-bold text-sm text-slate-800 dark:text-white">Notifications</p>
              </div>
              {notifications.length > 0 ? notifications.map((n, i) => (
                <div key={i} className="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer transition-colors">
                  <div className="flex items-start gap-2.5">
                    <div className={`w-2 h-2 rounded-full ${n.dot} mt-1.5 flex-shrink-0`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-800 dark:text-white">{n.title}</p>
                      <p className="text-xs text-slate-400">{n.desc}</p>
                    </div>
                    <span className="text-xs text-slate-300 dark:text-slate-500 flex-shrink-0">{n.time}</span>
                  </div>
                </div>
              )) : (
                <div className="px-4 py-6 text-center text-sm text-slate-400">No notifications</div>
              )}
              <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-700">
                <button className="text-xs text-blue-600 font-medium hover:underline">View all notifications</button>
              </div>
            </div>
          )}
        </div>

        {/* User Account Dropdown Menu */}
        <div className="relative" ref={menuRef}>
          <button 
            onClick={() => setMenuOpen(!menuOpen)}
            className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-md hover:scale-105 transition-transform overflow-hidden"
          >
            {profilePhoto ? (
              <img src={profilePhoto} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              initials
            )}
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700 py-2 z-50 animate-fade-in-up">
              {/* User details summary */}
              <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-700">
                <p className="text-xs font-bold text-slate-800 dark:text-white truncate">
                  {user ? `${user.first_name} ${user.last_name}` : "Admin User"}
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  {user?.role || "Administrator Officer"}
                </p>
              </div>

              {/* Navigation Items */}
              <div className="p-1 space-y-0.5">
                <Link
                  href="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-600 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-700/50 hover:text-slate-800 dark:hover:text-white transition-colors"
                >
                  <User size={15} />
                  My Profile
                </Link>
                <Link
                  href="/settings"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-600 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-700/50 hover:text-slate-800 dark:hover:text-white transition-colors"
                >
                  <Settings size={15} />
                  Settings
                </Link>
              </div>

              {/* Logout Button */}
              <div className="p-1 border-t border-slate-100 dark:border-slate-700 mt-1">
                <button
                  onClick={() => { setMenuOpen(false); handleLogout(); }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors w-full text-left"
                >
                  <LogOut size={15} />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
