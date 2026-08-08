"use client";
import { Users, CalendarCheck, DollarSign, CalendarOff, TrendingUp, FolderOpen } from "lucide-react";

const modules = [
  {
    title: "Employee Directory",
    description: "Manage complete employee profiles, roles, and historical records with powerful search and filters.",
    icon: Users,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    preview: (
      <div className="flex flex-col gap-3 p-5 pt-6">
        {[1,2,3].map(i => (
          <div key={i} className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-white/10" />
            <div className="flex-1">
              <div className="w-28 h-2 bg-white/20 rounded-full mb-2" />
              <div className="w-20 h-1.5 bg-white/10 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    )
  },
  {
    title: "Attendance Tracking",
    description: "Real-time monitoring of daily logs, late arrivals, and absences with automated reporting.",
    icon: CalendarCheck,
    color: "text-green-400",
    bg: "bg-green-500/10",
    preview: (
      <div className="p-5 pt-6 grid grid-cols-2 gap-3 h-full content-start">
        <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4 text-center">
          <div className="w-8 h-5 mx-auto bg-green-400/30 rounded mb-2" />
          <div className="w-12 h-1.5 mx-auto bg-green-400/20 rounded" />
        </div>
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 text-center">
          <div className="w-8 h-5 mx-auto bg-amber-400/30 rounded mb-2" />
          <div className="w-12 h-1.5 mx-auto bg-amber-400/20 rounded" />
        </div>
      </div>
    )
  },
  {
    title: "Payroll Processing",
    description: "Automate complex salary calculations, tax deductions, and generate downloadable payslips.",
    icon: DollarSign,
    color: "text-violet-400",
    bg: "bg-violet-500/10",
    preview: (
      <div className="p-5 pt-6">
        <div className="flex items-end gap-2 h-24 w-full mb-2">
          {[40, 60, 45, 80, 50, 90, 75].map((h, i) => (
            <div key={i} className="flex-1 bg-violet-400/30 rounded-t-sm" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
    )
  },
  {
    title: "Leave Management",
    description: "Streamlined workflow for requesting, approving, and tracking employee leave balances.",
    icon: CalendarOff,
    color: "text-orange-400",
    bg: "bg-orange-500/10",
    preview: (
      <div className="p-5 pt-6 flex flex-col gap-4">
        <div className="bg-white/5 border border-white/10 rounded-xl p-3 flex justify-between items-center">
           <div className="w-20 h-2 bg-white/20 rounded-full" />
           <div className="w-8 h-8 rounded-lg bg-green-400/20 border border-green-400/30" />
        </div>
        <div className="bg-white/5 border border-white/10 rounded-xl p-3 flex justify-between items-center opacity-50">
           <div className="w-24 h-2 bg-white/20 rounded-full" />
           <div className="w-8 h-8 rounded-lg bg-orange-400/20 border border-orange-400/30" />
        </div>
      </div>
    )
  },
  {
    title: "Financial Overview",
    description: "Track organizational expenses and revenues with clear visual charts and ledgers.",
    icon: TrendingUp,
    color: "text-pink-400",
    bg: "bg-pink-500/10",
    preview: (
      <div className="p-5 pt-8 h-full">
        <div className="relative w-full h-20 border-b border-l border-white/10">
           {/* Line chart mock */}
           <svg className="absolute inset-0 w-full h-full text-pink-400 overflow-visible" preserveAspectRatio="none">
             <path d="M0,40 C20,20 40,50 60,30 C80,10 100,20 120,5" fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
           </svg>
        </div>
      </div>
    )
  },
  {
    title: "Document Vault",
    description: "Secure storage for organizational policies, contracts, and confidential HR forms.",
    icon: FolderOpen,
    color: "text-cyan-400",
    bg: "bg-cyan-500/10",
    preview: (
      <div className="p-5 pt-8 grid grid-cols-3 gap-3">
        {[1,2,3,4,5,6].map(i => (
          <div key={i} className="aspect-square rounded-xl bg-white/5 border border-white/10 flex flex-col items-center justify-center p-2">
            <div className="w-8 h-8 bg-cyan-400/20 rounded mb-2" />
            <div className="w-10 h-1.5 bg-white/20 rounded-full" />
          </div>
        ))}
      </div>
    )
  },
];

export default function ModulesSection() {
  return (
    <section id="modules" className="py-32 relative z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-6 leading-tight">
            Powerful modules, <span className="text-slate-500">seamlessly integrated.</span>
          </h2>
          <p className="text-lg text-slate-400">
            Everything connects automatically. When an employee is approved for leave, their attendance and payroll are updated instantly.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <div 
                key={mod.title} 
                className="group relative flex flex-col rounded-[2rem] glass-card overflow-hidden"
              >
                {/* Visual Preview Area */}
                <div className={`h-56 w-full ${mod.bg} relative overflow-hidden flex justify-center border-b border-white/5`}>
                  <div className="w-[85%] mt-10 bg-[#021224] rounded-t-2xl border border-white/10 border-b-0 overflow-hidden transition-transform duration-500 group-hover:translate-y-2 shadow-2xl">
                    {/* Mock Window Header */}
                    <div className="h-8 bg-white/5 border-b border-white/10 flex items-center px-4 gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-slate-600" />
                      <div className="w-2.5 h-2.5 rounded-full bg-slate-500" />
                      <div className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                    </div>
                    {/* Preview Content */}
                    <div className="h-full bg-transparent">
                      {mod.preview}
                    </div>
                  </div>
                </div>

                {/* Text Area */}
                <div className="p-8">
                  <div className="flex items-center gap-4 mb-5">
                    <div className={`w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center ${mod.color}`}>
                      <Icon size={24} strokeWidth={2} />
                    </div>
                    <h3 className="text-xl font-bold text-white">
                      {mod.title}
                    </h3>
                  </div>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    {mod.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
