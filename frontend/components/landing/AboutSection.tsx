"use client";
import { CheckCircle2, Building2, TrendingUp, Users } from "lucide-react";

export default function AboutSection() {
  return (
    <section id="about" className="py-32 relative z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-20 items-center">
          
          {/* Left: Illustration / Abstract composition */}
          <div className="relative animate-fade-in-up">
            <div className="aspect-square w-full max-w-md mx-auto relative">
              {/* Decorative background */}
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/20 to-blue-600/20 rounded-[2.5rem] transform -rotate-6 transition-transform hover:rotate-0 duration-700 blur-[2px]" />
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-400/10 to-blue-500/10 rounded-[2.5rem] transform rotate-3 transition-transform hover:rotate-0 duration-700" />
              
              {/* Main Content card */}
              <div className="absolute inset-0 glass-card rounded-[2.5rem] p-10 flex flex-col justify-between">
                <div>
                  <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-8 shadow-[0_0_15px_rgba(255,255,255,0.1)]">
                    <Building2 size={28} className="text-cyan-400" />
                  </div>
                  <h4 className="text-3xl font-bold text-white mb-3">Built for Scale</h4>
                  <p className="text-slate-400 leading-relaxed text-sm">AdminCore was designed specifically to handle the administrative load of rapidly growing organizations without breaking a sweat.</p>
                </div>
                
                <div className="grid grid-cols-2 gap-6 border-t border-white/10 pt-8 mt-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp size={18} className="text-green-400" />
                      <span className="font-bold text-white">Productivity</span>
                    </div>
                    <span className="text-sm text-slate-400">+45% average increase</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Users size={18} className="text-blue-400" />
                      <span className="font-bold text-white">Retention</span>
                    </div>
                    <span className="text-sm text-slate-400">+20% employee satisfaction</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Copy */}
          <div className="animate-fade-in-up delay-200">
            <h2 className="text-sm font-semibold text-cyan-400 tracking-widest uppercase mb-4">
              About AdminCore
            </h2>
            <h3 className="text-3xl md:text-5xl font-bold text-white mb-6 leading-tight">
              Our mission is to simplify organizational management.
            </h3>
            <p className="text-lg text-slate-400 mb-6 leading-relaxed">
              We believe that administrative officers shouldn't spend their days fighting with spreadsheets and disjointed tools. Your focus should be on building a great culture and driving the organization forward.
            </p>
            <p className="text-lg text-slate-400 mb-10 leading-relaxed">
              That's why we built AdminCore — a unified, intelligent platform that brings all your HR, finance, and operational data into one beautiful, easy-to-use interface.
            </p>
            
            <div className="space-y-4">
              {["Eliminate manual data entry", "Ensure data accuracy and compliance", "Empower decision making with real-time analytics"].map((text, i) => (
                <div key={text} className="flex items-center gap-4 animate-fade-in-up" style={{ animationDelay: `${300 + i * 100}ms` }}>
                  <div className="w-6 h-6 rounded-full bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 size={14} className="text-cyan-400" />
                  </div>
                  <span className="text-slate-300 font-medium">{text}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
