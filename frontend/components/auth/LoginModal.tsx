"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { X, LogIn, Loader2, Eye, EyeOff, Shield, AlertCircle } from "lucide-react";
import { useUIStore } from "@/store/ui.store";
import { authService } from "@/services/auth.service";

export default function LoginModal() {
  const { isLoginModalOpen, closeLoginModal, openRegisterModal } = useUIStore();
  const router = useRouter();
  const usernameRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({ username: "", password: "" });
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Focus username on open
  useEffect(() => {
    if (isLoginModalOpen) {
      setTimeout(() => usernameRef.current?.focus(), 200);
      setForm({ username: "", password: "" });
      setError("");
      setFieldErrors({});
    }
  }, [isLoginModalOpen]);

  // Close on Escape
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLoginModal();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [closeLoginModal]);

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!form.username.trim()) errors.username = "Username is required.";
    if (!form.password.trim()) errors.password = "Password is required.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setError("");
    try {
      await authService.login({
        username: form.username,
        password: form.password,
      });
      closeLoginModal();
      router.push("/dashboard");
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } };
      if (axiosError.response?.data?.errors) {
        const first = Object.values(axiosError.response.data.errors)[0];
        setError(Array.isArray(first) ? first[0] : String(first));
      } else if (axiosError.response?.data?.message) {
        setError(axiosError.response.data.message);
      } else {
        setError("An unexpected error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const switchToRegister = () => {
    closeLoginModal();
    openRegisterModal();
  };

  if (!isLoginModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) closeLoginModal(); }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md animate-fade-in-up" style={{ animationDuration: '0.2s' }} />

      {/* Modal */}
      <div className="relative w-full max-w-md glass-panel rounded-3xl p-8 animate-fade-in-up" style={{ animationDuration: '0.3s' }}>
        {/* Close */}
        <button
          onClick={closeLoginModal}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:border-white/30 transition-all"
        >
          <X size={16} />
        </button>

        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center mb-5 shadow-[0_0_20px_rgba(6,182,212,0.4)]">
            <Shield size={28} className="text-white" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Welcome Back</h2>
          <p className="text-slate-400 text-sm">Sign in to your AdminCore account</p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-3 animate-fade-in-up" style={{ animationDuration: '0.2s' }}>
            <AlertCircle size={18} className="flex-shrink-0" />
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Username</label>
            <input
              ref={usernameRef}
              type="text"
              value={form.username}
              onChange={(e) => { setForm({ ...form, username: e.target.value }); setFieldErrors({ ...fieldErrors, username: "" }); }}
              className={`w-full bg-white/5 border rounded-xl px-4 py-3.5 text-sm text-white focus:outline-none focus:bg-white/10 transition-all placeholder-slate-600 ${
                fieldErrors.username ? "border-red-500/50 focus:border-red-500" : "border-white/10 focus:border-cyan-500/50"
              }`}
              placeholder="Enter your username"
            />
            {fieldErrors.username && <p className="text-red-400 text-xs mt-1.5">{fieldErrors.username}</p>}
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={(e) => { setForm({ ...form, password: e.target.value }); setFieldErrors({ ...fieldErrors, password: "" }); }}
                className={`w-full bg-white/5 border rounded-xl px-4 py-3.5 text-sm text-white focus:outline-none focus:bg-white/10 transition-all placeholder-slate-600 pr-12 ${
                  fieldErrors.password ? "border-red-500/50 focus:border-red-500" : "border-white/10 focus:border-cyan-500/50"
                }`}
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-white transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {fieldErrors.password && <p className="text-red-400 text-xs mt-1.5">{fieldErrors.password}</p>}
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={remember}
                onChange={() => setRemember(!remember)}
                className="w-4 h-4 rounded border-white/20 bg-white/5 text-cyan-500 focus:ring-cyan-500/50"
              />
              <span className="text-sm text-slate-400">Remember me</span>
            </label>
            <button type="button" className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors">Forgot password?</button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-4 rounded-xl font-semibold flex items-center justify-center gap-2.5 text-base mt-2 disabled:opacity-60"
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : <><LogIn size={18} /> Sign In</>}
          </button>
        </form>

        {/* Footer */}
        <p className="text-sm text-slate-400 text-center mt-6">
          Don&apos;t have an account?{" "}
          <button onClick={switchToRegister} className="text-cyan-400 hover:text-cyan-300 font-semibold transition-colors">
            Register here
          </button>
        </p>
      </div>
    </div>
  );
}
