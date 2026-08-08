"use client";
import { useEffect, useState } from "react";

export default function AnimatedBackground() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <div className="fixed inset-0 bg-[#021224] -z-50" />;

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none -z-50 bg-[#021224]">
      {/* Wave Gradients / Orbs */}
      <div 
        className="absolute top-[-20%] left-[-10%] w-[70vw] h-[70vw] rounded-full blur-[120px] opacity-40 mix-blend-screen animate-pulse-glow"
        style={{ 
          background: 'radial-gradient(circle, rgba(3,105,161,0.8) 0%, rgba(2,132,199,0) 70%)',
          animationDuration: '10s' 
        }}
      />
      <div 
        className="absolute bottom-[-20%] right-[-10%] w-[60vw] h-[60vw] rounded-full blur-[100px] opacity-30 mix-blend-screen animate-pulse-glow"
        style={{ 
          background: 'radial-gradient(circle, rgba(6,182,212,0.6) 0%, rgba(2,132,199,0) 70%)',
          animationDuration: '12s',
          animationDelay: '2s' 
        }}
      />
      <div 
        className="absolute top-[40%] left-[60%] w-[50vw] h-[50vw] rounded-full blur-[140px] opacity-20 mix-blend-screen animate-pulse-glow"
        style={{ 
          background: 'radial-gradient(circle, rgba(12,74,110,0.8) 0%, rgba(2,18,36,0) 70%)',
          animationDuration: '15s',
          animationDelay: '1s'
        }}
      />

      {/* Floating Particles */}
      {Array.from({ length: 20 }).map((_, i) => (
        <div
          key={i}
          className="absolute rounded-full bg-white opacity-20 blur-[1px]"
          style={{
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
            width: `${Math.random() * 4 + 2}px`,
            height: `${Math.random() * 4 + 2}px`,
            animation: `float-slow ${Math.random() * 5 + 5}s ease-in-out infinite alternate`,
            animationDelay: `${Math.random() * 5}s`,
          }}
        />
      ))}
      
      {/* Light Streaks / Lines */}
      <div className="absolute top-1/4 -left-[20%] w-[140%] h-[1px] bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent transform -rotate-12 blur-[2px]" />
      <div className="absolute bottom-1/3 -left-[20%] w-[140%] h-[1px] bg-gradient-to-r from-transparent via-blue-500/10 to-transparent transform rotate-6 blur-[2px]" />
      
      {/* Overlay noise texture (optional but adds premium feel) */}
      <div 
        className="absolute inset-0 opacity-[0.03] pointer-events-none mix-blend-overlay"
        style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }}
      />
    </div>
  );
}
