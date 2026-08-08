"use client";
import { useState } from "react";
import { Send, CheckCircle2, Loader2, MessageSquare } from "lucide-react";

export default function ContactSection() {
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setTimeout(() => setStatus("success"), 1500);
  };

  return (
    <section id="contact" className="py-32 relative z-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="glass-card overflow-hidden">
          <div className="grid md:grid-cols-5 h-full">
            
            {/* Left side info */}
            <div className="md:col-span-2 bg-[#021224]/80 p-10 text-white flex flex-col justify-between relative overflow-hidden border-r border-white/5">
              <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />
              
              <div className="relative z-10">
                <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mb-6 border border-white/10 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                  <MessageSquare size={24} className="text-cyan-400" />
                </div>
                <h3 className="text-2xl font-bold mb-3">Get in touch</h3>
                <p className="text-slate-400 text-sm leading-relaxed mb-8">
                  Whether you have a question about features, pricing, or anything else, our team is ready to answer all your questions.
                </p>
              </div>

              <div className="relative z-10 space-y-4 text-sm text-slate-300">
                <p className="flex items-center gap-4"><span className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">✉</span> hello@admincore.app</p>
                <p className="flex items-center gap-4"><span className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">☎</span> +1 (555) 000-0000</p>
                <p className="flex items-center gap-4"><span className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">📍</span> San Francisco, CA</p>
              </div>
            </div>

            {/* Right side form */}
            <div className="md:col-span-3 p-10 bg-white/[0.02]">
              {status === "success" ? (
                <div className="h-full flex flex-col items-center justify-center text-center animate-fade-in-up py-12">
                  <div className="w-16 h-16 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center mb-6 shadow-[0_0_20px_rgba(34,197,94,0.3)]">
                    <CheckCircle2 size={32} className="text-green-400" />
                  </div>
                  <h4 className="text-2xl font-bold text-white mb-3">Message Sent!</h4>
                  <p className="text-slate-400">We'll get back to you as soon as possible.</p>
                  <button 
                    onClick={() => setStatus("idle")}
                    className="mt-8 text-sm font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6 animate-fade-in-up">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="col-span-2 sm:col-span-1 space-y-2">
                      <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">First Name</label>
                      <input required type="text" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500/50 focus:bg-white/10 transition-colors placeholder-slate-600" placeholder="Jane" />
                    </div>
                    <div className="col-span-2 sm:col-span-1 space-y-2">
                      <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Last Name</label>
                      <input required type="text" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500/50 focus:bg-white/10 transition-colors placeholder-slate-600" placeholder="Doe" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Work Email</label>
                    <input required type="email" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500/50 focus:bg-white/10 transition-colors placeholder-slate-600" placeholder="jane@company.com" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Message</label>
                    <textarea required rows={4} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500/50 focus:bg-white/10 transition-colors placeholder-slate-600 resize-none" placeholder="How can we help you?" />
                  </div>
                  <button 
                    disabled={status === "loading"}
                    className="btn-primary w-full py-4 rounded-xl font-semibold flex items-center justify-center gap-2 mt-4"
                  >
                    {status === "loading" ? <Loader2 size={18} className="animate-spin" /> : <><Send size={18} /> Send Message</>}
                  </button>
                </form>
              )}
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
