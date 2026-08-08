"use client";
import { useEffect, useState, useRef } from "react";

export default function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const trailingRef = useRef<HTMLDivElement>(null);
  
  const [isHovering, setIsHovering] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Track actual mouse position
  const mouse = useRef({ x: 0, y: 0 });
  // Track trailing position
  const trailing = useRef({ x: 0, y: 0 });

  useEffect(() => {
    // Only run on non-touch devices
    if (window.matchMedia("(hover: none)").matches) return;

    const updateMousePos = (e: MouseEvent) => {
      mouse.current = { x: e.clientX, y: e.clientY };
      if (!isVisible) setIsVisible(true);
    };

    const handleMouseLeave = () => setIsVisible(false);
    const handleMouseEnter = () => setIsVisible(true);

    // Interactive elements detection
    const handleHoverStart = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'A' || 
        target.tagName === 'BUTTON' || 
        target.closest('a') || 
        target.closest('button') ||
        target.classList.contains('interactive-card') ||
        target.closest('.interactive-card')
      ) {
        setIsHovering(true);
      }
    };
    
    const handleHoverEnd = () => setIsHovering(false);

    window.addEventListener("mousemove", updateMousePos);
    window.addEventListener("mouseout", handleMouseLeave);
    window.addEventListener("mouseover", handleMouseEnter);
    window.addEventListener("mouseover", handleHoverStart);
    window.addEventListener("mouseout", handleHoverEnd);

    let animationFrameId: number;

    const render = () => {
      // Easing factor for trailing
      const ease = 0.15;
      
      trailing.current.x += (mouse.current.x - trailing.current.x) * ease;
      trailing.current.y += (mouse.current.y - trailing.current.y) * ease;

      // Update primary cursor
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${mouse.current.x}px, ${mouse.current.y}px, 0) translate(-50%, -50%) scale(${isHovering ? 1.5 : 1})`;
      }

      // Update trailing cursor
      if (trailingRef.current) {
        trailingRef.current.style.transform = `translate3d(${trailing.current.x}px, ${trailing.current.y}px, 0) translate(-50%, -50%) scale(${isHovering ? 1.2 : 1})`;
        trailingRef.current.style.opacity = isHovering ? "0.8" : "0.5";
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("mousemove", updateMousePos);
      window.removeEventListener("mouseout", handleMouseLeave);
      window.removeEventListener("mouseover", handleMouseEnter);
      window.removeEventListener("mouseover", handleHoverStart);
      window.removeEventListener("mouseout", handleHoverEnd);
      cancelAnimationFrame(animationFrameId);
    };
  }, [isVisible, isHovering]);

  if (!isVisible) return null;

  return (
    <>
      {/* Primary dot */}
      <div 
        ref={cursorRef}
        className="fixed top-0 left-0 w-2 h-2 bg-white rounded-full pointer-events-none z-[100] mix-blend-difference transition-transform duration-100 ease-out shadow-[0_0_10px_rgba(255,255,255,0.8)]"
      />
      {/* Trailing glowing orb */}
      <div 
        ref={trailingRef}
        className="fixed top-0 left-0 w-8 h-8 rounded-full pointer-events-none z-[99] transition-all duration-100 ease-out border border-cyan-400/30 bg-cyan-500/10 backdrop-blur-[2px] shadow-[0_0_20px_rgba(6,182,212,0.4)]"
      />
    </>
  );
}
