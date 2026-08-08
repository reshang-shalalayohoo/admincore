"use client";
import { UserPlus, CalendarClock, CreditCard, FileCheck } from "lucide-react";

const steps = [
  {
    icon: UserPlus,
    title: "1. Onboard Employees",
    desc: "Create comprehensive profiles with roles, departments, and access levels in seconds."
  },
  {
    icon: CalendarClock,
    title: "2. Track Attendance",
    desc: "Employees log time. The system automatically calculates hours, overtime, and lateness."
  },
  {
    icon: CreditCard,
    title: "3. Run Payroll",
    desc: "Attendance and leave data syncs to payroll for one-click salary processing and payslip generation."
  },
  {
    icon: FileCheck,
    title: "4. Generate Reports",
    desc: "Export compliance-ready documents, financial summaries, and operational insights instantly."
  },
];

export default function WorkflowSection() {
  return (
    <section id="workflow" className="py-32 relative z-10 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid lg:grid-cols-2 gap-20 items-center">
          <div className="animate-fade-in-up">
            <h2 className="text-sm font-semibold text-cyan-400 tracking-widest uppercase mb-4">
              How it works
            </h2>
            <h3 className="text-3xl md:text-5xl font-bold text-white mb-6 leading-tight">
              A seamless operational workflow.
            </h3>
            <p className="text-lg text-slate-400 mb-10 leading-relaxed max-w-lg">
              AdminCore connects every stage of your administrative process. Data flows naturally from one module to the next, eliminating duplicate data entry and reducing errors.
            </p>
            
            <button className="btn-secondary px-8 py-4 rounded-xl text-sm font-semibold">
              Read the documentation
            </button>
          </div>

          <div className="relative animate-fade-in-up delay-200">
            {/* Connecting line */}
            <div className="absolute left-[31px] top-[40px] bottom-[40px] w-0.5 bg-gradient-to-b from-cyan-400 via-blue-500/50 to-transparent blur-[1px]" />
            <div className="absolute left-[31px] top-[40px] bottom-[40px] w-0.5 bg-gradient-to-b from-cyan-400 via-blue-500 to-transparent opacity-50" />
            
            <div className="space-y-10">
              {steps.map((step, i) => {
                const Icon = step.icon;
                return (
                  <div key={i} className="relative pl-20 group">
                    <div className="absolute left-0 top-1 w-16 h-16 rounded-full bg-[#021224] border-2 border-white/10 flex items-center justify-center transition-colors duration-300 group-hover:border-cyan-400 group-hover:bg-cyan-500/10 z-10 shadow-[0_0_15px_rgba(0,0,0,0.5)] group-hover:shadow-[0_0_20px_rgba(6,182,212,0.4)]">
                      <Icon size={24} className="text-slate-500 group-hover:text-cyan-400 transition-colors duration-300" />
                    </div>
                    
                    <div className="glass-card rounded-[2rem] p-8">
                      <h4 className="text-xl font-bold text-white mb-3">
                        {step.title}
                      </h4>
                      <p className="text-slate-400 text-sm leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
