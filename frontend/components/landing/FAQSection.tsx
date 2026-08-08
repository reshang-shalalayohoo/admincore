"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

const faqs = [
  {
    q: "Is AdminCore suitable for small businesses?",
    a: "Yes, AdminCore is designed to scale. Whether you have 10 employees or 10,000, our system adapts to your organizational complexity without feeling bloated."
  },
  {
    q: "How secure is my organization's data?",
    a: "We employ bank-level encryption, role-based access control, and strict compliance measures to ensure your data is secure, private, and always available."
  },
  {
    q: "Can I integrate AdminCore with my existing accounting software?",
    a: "AdminCore provides comprehensive data exports (CSV, PDF, Excel) that are compatible with major accounting platforms. Direct API integrations are available on the Enterprise plan."
  },
  {
    q: "Is there a mobile app available?",
    a: "The AdminCore web application is fully responsive and behaves like a native app on mobile devices. Employees can easily clock in, request leave, and view payslips from their phones."
  },
  {
    q: "How long does onboarding typically take?",
    a: "Most organizations complete the initial setup and data migration within a few hours. We provide intuitive import tools to bring in your existing employee data seamlessly."
  }
];

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="py-32 relative z-10">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16 animate-fade-in-up">
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-6 leading-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-lg text-slate-400">
            Everything you need to know about the product and billing.
          </p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, i) => {
            const isOpen = openIndex === i;
            return (
              <div 
                key={i} 
                className={`glass-card transition-all duration-300 overflow-hidden ${
                  isOpen 
                    ? "bg-white/5 border-cyan-500/30 shadow-[0_0_20px_rgba(6,182,212,0.15)]" 
                    : "bg-white/[0.02] border-white/5 hover:border-white/20"
                }`}
              >
                <button
                  onClick={() => setOpenIndex(isOpen ? null : i)}
                  className="flex items-center justify-between w-full p-6 text-left"
                >
                  <span className={`font-semibold text-lg transition-colors ${
                    isOpen ? "text-cyan-400" : "text-white"
                  }`}>
                    {faq.q}
                  </span>
                  <ChevronDown 
                    className={`flex-shrink-0 text-slate-500 transition-transform duration-300 ${isOpen ? "rotate-180 text-cyan-400" : "group-hover:text-white"}`} 
                  />
                </button>
                <div 
                  className={`px-6 transition-all duration-300 ease-in-out origin-top ${
                    isOpen ? "max-h-40 pb-6 opacity-100" : "max-h-0 pb-0 opacity-0"
                  }`}
                >
                  <p className="text-slate-400 leading-relaxed text-sm">
                    {faq.a}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
