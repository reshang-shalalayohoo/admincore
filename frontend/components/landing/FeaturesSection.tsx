"use client";
import { 
  Zap, Shield, Database, Lock, Globe, Clock 
} from "lucide-react";

const features = [
  {
    icon: Zap,
    title: "Lightning Fast",
    description: "Built on Next.js 15 and Laravel 12 for unparalleled speed and responsive interactions.",
  },
  {
    icon: Shield,
    title: "Enterprise Security",
    description: "Role-based access control (RBAC), secure sessions, and encrypted data storage.",
  },
  {
    icon: Database,
    title: "Centralized Data",
    description: "Keep all your employee records, attendance, and payroll in a single source of truth.",
  },
  {
    icon: Lock,
    title: "Privacy First",
    description: "Compliant with modern data privacy standards, ensuring your organization's data remains yours.",
  },
  {
    icon: Globe,
    title: "Accessible Anywhere",
    description: "Cloud-native architecture means you can manage your workforce from any device, anywhere.",
  },
  {
    icon: Clock,
    title: "Real-time Sync",
    description: "Changes in attendance or leave requests reflect instantly across all administrative dashboards.",
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="py-32 relative z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-20 animate-fade-in-up">
          <h2 className="text-sm font-semibold text-cyan-400 tracking-widest uppercase mb-4">
            Core Infrastructure
          </h2>
          <h3 className="text-3xl md:text-5xl font-bold text-white mb-6 leading-tight">
            Everything you need to scale.
          </h3>
          <p className="text-lg text-slate-400">
            AdminCore provides a robust foundation for modern organizations, eliminating the need for fragmented tools and manual spreadsheets.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div 
                key={feature.title}
                className="glass-card p-10 flex flex-col items-start text-left animate-fade-in-up"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-8 text-cyan-400 transition-transform duration-300 hover:scale-110 hover:rotate-3 hover:text-white">
                  <Icon size={28} strokeWidth={1.5} />
                </div>
                <h4 className="text-xl font-bold text-white mb-4">
                  {feature.title}
                </h4>
                <p className="text-slate-400 leading-relaxed text-sm">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
