"use client";
import { useEffect, useRef, useState } from "react";

const stats = [
  { value: 50000, suffix: "+", label: "Employees Managed",   description: "Across hundreds of organizations." },
  { value: 99,    suffix: "%", label: "Uptime Guaranteed",   description: "Enterprise-grade reliability." },
  { value: 12,    suffix: "M+",label: "Payroll Processed",   description: "Accurately calculated every month." },
  { value: 24,    suffix: "/7",label: "Support Available",   description: "We are here when you need us." },
];

function AnimatedCounter({ end, duration = 2000 }: { end: number; duration?: number }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          let startTimestamp: number | null = null;
          const step = (timestamp: number) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            setCount(Math.floor(progress * end));
            if (progress < 1) {
              window.requestAnimationFrame(step);
            }
          };
          window.requestAnimationFrame(step);
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [end, duration]);

  return <span ref={ref}>{count.toLocaleString()}</span>;
}

export default function StatsSection() {
  return (
    <section className="py-24 relative z-10 border-y border-white/5 bg-[#021224]/50 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12">
          {stats.map((stat, i) => (
            <div key={i} className="flex flex-col border-l border-white/10 pl-8 animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
              <div className="text-4xl md:text-6xl font-extrabold tracking-tight text-white mb-3 font-mono drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
                {typeof stat.value === 'number' && stat.value > 100 ? (
                  <AnimatedCounter end={stat.value} />
                ) : (
                  stat.value
                )}
                <span className="text-cyan-400">{stat.suffix}</span>
              </div>
              <p className="text-base font-bold text-white mb-1 tracking-wide">
                {stat.label}
              </p>
              <p className="text-sm text-slate-400">
                {stat.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
