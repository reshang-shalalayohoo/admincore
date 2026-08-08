"use client";

import { useEffect, useRef } from "react";

/**
 * Attaches an IntersectionObserver to a section ref.
 * Adds `.visible` class to all `.fade-in-up` children when the section enters the viewport.
 */
export function useScrollReveal(threshold = 0.1) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const targets = el.querySelectorAll<HTMLElement>(".fade-in-up");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            // Stagger: add visible with a small delay per item
            targets.forEach((target, i) => {
              setTimeout(() => {
                target.classList.add("visible");
              }, i * 60);
            });
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return ref;
}
