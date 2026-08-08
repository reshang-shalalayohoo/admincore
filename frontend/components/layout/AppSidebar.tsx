"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Shield, LayoutDashboard, Megaphone, Users, UserCog,
  TrendingUp, DollarSign, CalendarOff, FolderOpen,
  CalendarCheck, BarChart3, ChevronLeft, ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Dashboard",              href: "/dashboard",     icon: LayoutDashboard },
  { label: "Announcements",          href: "/announcements", icon: Megaphone       },
  { label: "Employee Records",       href: "/employees",     icon: Users           },
  { label: "Manage Accounts",        href: "/accounts",      icon: UserCog         },
  { label: "Financial Management",   href: "/financial",     icon: TrendingUp      },
  { label: "Payroll Management",     href: "/payroll",       icon: DollarSign      },
  { label: "Leave Management",       href: "/leave",         icon: CalendarOff     },
  { label: "Documents",              href: "/documents",     icon: FolderOpen      },
  { label: "Attendance Monitoring",  href: "/attendance",    icon: CalendarCheck   },
  { label: "Reports & Analytics",    href: "/reports",       icon: BarChart3       },
];

export default function AppSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "relative flex flex-col h-screen border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all duration-300 ease-in-out flex-shrink-0",
        collapsed ? "w-[72px]" : "w-64"
      )}
    >
      {/* Logo */}
      <div className={cn(
        "flex items-center h-16 px-4 border-b border-slate-100 dark:border-slate-800",
        collapsed ? "justify-center" : "gap-3"
      )}>
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-md">
          <Shield className="w-4.5 h-4.5 text-white" />
        </div>
        {!collapsed && (
          <span className="font-bold text-lg tracking-tight">
            <span className="text-blue-600">Admin</span>
            <span className="text-slate-700 dark:text-slate-200">Core</span>
          </span>
        )}
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-sm hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors z-10"
      >
        {collapsed
          ? <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
          : <ChevronLeft  className="w-3.5 h-3.5 text-slate-500" />
        }
      </button>

      {/* Main Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {!collapsed && (
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 mb-3">Main Menu</p>
        )}
        {navItems.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? label : undefined}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                collapsed ? "justify-center" : "",
                active
                  ? "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200"
              )}
            >
              <Icon className={cn("flex-shrink-0", active ? "text-blue-600" : "")} size={18} />
              {!collapsed && <span className="truncate">{label}</span>}
              {!collapsed && active && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-600 flex-shrink-0" />
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
