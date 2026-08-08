"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X, Shield, ChevronRight } from "lucide-react";
import { useUIStore } from "@/store/ui.store";

const links = [
  { label: "Features", href: "#features" },
  { label: "Modules",  href: "#modules" },
  { label: "Workflow", href: "#workflow" },
  { label: "About",    href: "#about" },
  { label: "FAQ",      href: "#faq" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { openLoginModal, openRegisterModal } = useUIStore();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled ? "py-4" : "py-6"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav
          className={`flex items-center justify-between px-6 py-4 mx-auto transition-all duration-300 rounded-2xl ${
            scrolled ? "glass-nav" : "bg-transparent"
          }`}
        >
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center transition-transform group-hover:scale-105 shadow-[0_0_15px_rgba(6,182,212,0.5)]">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight text-white">
              AdminCore
            </span>
          </Link>

          {/* Desktop Links */}
          <div className="hidden md:flex items-center gap-8">
            {links.map(({ label, href }) => (
              <Link
                key={label}
                href={href}
                className="nav-link text-sm font-medium pb-1"
              >
                {label}
              </Link>
            ))}
          </div>

          {/* Desktop Actions — now open modals */}
          <div className="hidden md:flex items-center gap-4">
            <button
              onClick={openLoginModal}
              className="text-sm font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              onClick={openRegisterModal}
              className="btn-primary flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
            >
              Sign Up <ChevronRight size={16} className="opacity-80" />
            </button>
          </div>

          {/* Mobile Toggle */}
          <button
            className="md:hidden p-2 text-white"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </nav>
      </div>

      {/* Mobile Menu */}
      <div
        className={`md:hidden absolute top-full left-4 right-4 mt-2 glass-panel rounded-2xl overflow-hidden transition-all duration-300 origin-top ${
          mobileOpen ? "opacity-100 scale-y-100 visible" : "opacity-0 scale-y-95 invisible"
        }`}
      >
        <div className="p-5 flex flex-col gap-4">
          {links.map(({ label, href }) => (
            <Link
              key={label}
              href={href}
              onClick={() => setMobileOpen(false)}
              className="text-base font-medium text-slate-200 px-4 py-2 rounded-lg hover:bg-white/5 transition-colors"
            >
              {label}
            </Link>
          ))}
          <div className="h-px bg-white/10 my-2" />
          <button
            onClick={() => { setMobileOpen(false); openLoginModal(); }}
            className="btn-secondary w-full px-4 py-3 rounded-xl text-center font-semibold text-sm"
          >
            Sign In
          </button>
          <button
            onClick={() => { setMobileOpen(false); openRegisterModal(); }}
            className="btn-primary w-full px-4 py-3 rounded-xl text-center font-semibold text-sm"
          >
            Sign Up
          </button>
        </div>
      </div>
    </header>
  );
}
