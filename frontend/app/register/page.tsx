"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shield, Eye, EyeOff, Loader2, ArrowLeft, CheckCircle2 } from "lucide-react";
import { authService } from "@/services/auth.service";

const requirements = [
  { label: "At least 8 characters",          test: (p: string) => p.length >= 8           },
  { label: "Contains uppercase letter",       test: (p: string) => /[A-Z]/.test(p)         },
  { label: "Contains number",                 test: (p: string) => /\d/.test(p)            },
  { label: "Contains special character",      test: (p: string) => /[!@#$%^&*]/.test(p)   },
];

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "", email: "", password: "", confirm: "", role: "officer",
  });
  const [showPw, setShowPw]   = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  const passwordStrength = requirements.filter(r => r.test(form.password)).length;
  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][passwordStrength];
  const strengthColor = ["", "bg-red-400", "bg-orange-400", "bg-yellow-400", "bg-green-500"][passwordStrength];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) { setError("Passwords do not match."); return; }
    if (passwordStrength < 3) { setError("Please use a stronger password."); return; }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("first_name", form.name.split(" ")[0] || form.name);
      fd.append("last_name", form.name.split(" ").slice(1).join(" ") || "");
      fd.append("email", form.email);
      fd.append("username", form.email.split("@")[0]);
      fd.append("password", form.password);
      fd.append("password_confirmation", form.confirm);
      await authService.register(fd);
      router.push("/login");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || "Registration failed.";
      setError(msg);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-4 py-12">
      <div className="fixed top-1/4 left-1/4 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-1/4 right-1/4 w-80 h-80 bg-cyan-400/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-md">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors mb-6">
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>

        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 shadow-xl border border-slate-100 dark:border-slate-700">
          {/* Logo */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg mb-4">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Create Account</h1>
            <p className="text-sm text-slate-400 mt-1">Join AdminCore today</p>
          </div>

          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm px-4 py-3 rounded-xl mb-5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Full Name</label>
              <input
                id="register-name"
                type="text"
                required
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                placeholder="Juan Dela Cruz"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-white/80 dark:bg-slate-800/80 text-slate-800 dark:text-white text-sm placeholder-slate-400 focus:border-blue-400 transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Email Address</label>
              <input
                id="register-email"
                type="email"
                required
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="juan@example.com"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-white/80 dark:bg-slate-800/80 text-slate-800 dark:text-white text-sm placeholder-slate-400 focus:border-blue-400 transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Role</label>
              <select
                id="register-role"
                value={form.role}
                onChange={e => setForm({ ...form, role: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-white/80 dark:bg-slate-800/80 text-slate-800 dark:text-white text-sm focus:border-blue-400 transition-all"
              >
                <option value="officer">Administrator Officer</option>
                <option value="admin">System Administrator</option>
                <option value="employee">Employee</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Password</label>
              <div className="relative">
                <input
                  id="register-password"
                  type={showPw ? "text" : "password"}
                  required
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  placeholder="Create a strong password"
                  className="w-full px-4 py-3 pr-12 rounded-xl border border-slate-200 dark:border-slate-600 bg-white/80 dark:bg-slate-800/80 text-slate-800 dark:text-white text-sm placeholder-slate-400 focus:border-blue-400 transition-all"
                />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Strength bar */}
              {form.password && (
                <div className="mt-2">
                  <div className="flex gap-1 mb-1">
                    {[1,2,3,4].map(i => (
                      <div key={i} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= passwordStrength ? strengthColor : "bg-slate-200 dark:bg-slate-700"}`} />
                    ))}
                  </div>
                  <p className="text-xs text-slate-400">Strength: <span className="font-medium">{strengthLabel}</span></p>
                </div>
              )}

              {/* Requirements */}
              <div className="mt-2 space-y-1">
                {requirements.map(({ label, test }) => (
                  <div key={label} className={`flex items-center gap-1.5 text-xs transition-colors ${test(form.password) ? "text-green-600" : "text-slate-400"}`}>
                    <CheckCircle2 className={`w-3 h-3 ${test(form.password) ? "fill-green-100" : ""}`} />
                    {label}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Confirm Password</label>
              <div className="relative">
                <input
                  id="register-confirm"
                  type={showConfirmPw ? "text" : "password"}
                  required
                  value={form.confirm}
                  onChange={e => setForm({ ...form, confirm: e.target.value })}
                  placeholder="Repeat your password"
                  className={`w-full px-4 py-3 pr-12 rounded-xl border text-sm placeholder-slate-400 focus:border-blue-400 transition-all bg-white/80 dark:bg-slate-800/80 text-slate-800 dark:text-white ${
                    form.confirm && form.password !== form.confirm
                      ? "border-red-400"
                      : "border-slate-200 dark:border-slate-600"
                  }`}
                />
                <button type="button" onClick={() => setShowConfirmPw(!showConfirmPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              id="register-submit"
              type="submit"
              disabled={loading}
              className="w-full btn-gradient btn-ripple flex items-center justify-center gap-2.5 py-3.5 rounded-xl text-sm font-semibold mt-2 disabled:opacity-60"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Creating Account...</>
              ) : "Create Account"}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-400">
            Already have an account?{" "}
            <Link href="/login" className="text-blue-600 font-semibold hover:underline">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
