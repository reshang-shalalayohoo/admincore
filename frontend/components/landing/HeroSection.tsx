"use client";
import Link from "next/link";
import { ChevronRight, Shield, CheckCircle2, LayoutDashboard, Users, CreditCard } from "lucide-react";

export default function HeroSection() {
  return (
    <section id="home" className="relative min-h-screen flex items-center pt-32 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative w-full z-10">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          
          {/* Left Column — Copy */}
          <div className="max-w-2xl animate-fade-in-up">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-panel text-cyan-400 text-sm font-medium mb-8">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
              </span>
              AdminCore 2.0 is now available
            </div>
            
            <h1 className="text-5xl lg:text-7xl font-extrabold tracking-tight text-white leading-[1.1] mb-6">
              The modern OS for <br/>
              <span className="text-gradient-cyan">organizational management.</span>
            </h1>
            
            <p className="text-lg md:text-xl text-slate-400 mb-10 leading-relaxed max-w-xl">
              Unify your workforce, automate payroll, and streamline daily operations with a platform designed for speed, clarity, and control.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 mb-8">
              <Link href="/register" className="btn-primary flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-base font-semibold">
                Start for free <ChevronRight size={18} />
              </Link>
              <Link href="#features" className="btn-secondary flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-base font-semibold">
                Explore Features
              </Link>
            </div>
            
            <div className="flex flex-wrap items-center gap-6 text-sm text-slate-400">
              <span className="flex items-center gap-2"><CheckCircle2 size={16} className="text-cyan-500" /> No credit card required</span>
              <span className="flex items-center gap-2"><CheckCircle2 size={16} className="text-cyan-500" /> 14-day free trial</span>
            </div>
          </div>

          {/* Right Column — Mockup */}
          <div className="relative hidden lg:block animate-fade-in-up delay-200">
            {/* Decorative rings */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] border border-white/5 rounded-full" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] border border-white/10 rounded-full" />
            
            {/* Mockup Dashboard */}
            <div className="relative z-10 glass-card p-5 animate-float w-full max-w-lg ml-auto">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center"><Shield size={14} className="text-white"/></div>
                  <div className="w-24 h-3 bg-white/10 rounded-full"/>
                </div>
                <div className="flex gap-2">
                  <div className="w-3 h-3 rounded-full bg-slate-600"/>
                  <div className="w-3 h-3 rounded-full bg-slate-500"/>
                  <div className="w-3 h-3 rounded-full bg-slate-400"/>
                </div>
              </div>
              
              {/* Content Grid */}
              <div className="grid grid-cols-2 gap-4 mb-5">
                <div className="bg-white/5 rounded-xl p-5 border border-white/10">
                  <Users size={20} className="text-cyan-400 mb-3"/>
                  <div className="w-16 h-2 bg-white/20 rounded-full mb-3"/>
                  <div className="w-10 h-5 bg-white/10 rounded-full"/>
                </div>
                <div className="bg-white/5 rounded-xl p-5 border border-white/10">
                  <CreditCard size={20} className="text-blue-400 mb-3"/>
                  <div className="w-16 h-2 bg-white/20 rounded-full mb-3"/>
                  <div className="w-12 h-5 bg-white/10 rounded-full"/>
                </div>
              </div>
              
              {/* Chart area */}
              <div className="bg-white/5 rounded-xl p-5 border border-white/10 h-36 flex items-end gap-3">
                {[40, 70, 45, 90, 65, 85].map((h, i) => (
                  <div key={i} className="flex-1 bg-gradient-to-t from-cyan-500 to-blue-500 rounded-t-sm opacity-80" style={{ height: `${h}%` }} />
                ))}
              </div>
              
              {/* Floating element */}
              <div className="absolute -left-16 top-24 glass-panel p-4 rounded-xl flex items-center gap-4 animate-float" style={{ animationDelay: '2s' }}>
                <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center border border-green-500/30"><CheckCircle2 size={24} className="text-green-400"/></div>
                <div>
                  <div className="w-24 h-2 bg-white/80 rounded-full mb-2"/>
                  <div className="w-16 h-1.5 bg-white/40 rounded-full"/>
                </div>
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </section>
  );
}
