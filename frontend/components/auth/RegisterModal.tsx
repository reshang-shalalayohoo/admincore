"use client";
import { useState, useEffect, useRef } from "react";
import { X, Loader2, UserPlus, CheckCircle2, Upload, ChevronLeft, ChevronRight, AlertCircle, Eye, EyeOff } from "lucide-react";
import { useUIStore } from "@/store/ui.store";
import { authService } from "@/services/auth.service";

const STEPS = ["Personal", "Employment", "Professional", "Account", "Uploads"];

interface FormData {
  [key: string]: string | File | null;
}

export default function RegisterModal() {
  const { isRegisterModalOpen, closeRegisterModal, openLoginModal } = useUIStore();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  const [form, setForm] = useState<FormData>({
    first_name: "", middle_name: "", last_name: "", suffix: "",
    gender: "", date_of_birth: "", civil_status: "", nationality: "",
    address: "", contact_number: "", personal_email: "",
    teacher_id: "", department: "", position: "",
    employment_status: "", date_hired: "", advisory_class: "", subject_specialization: "",
    prc_license: "", prc_expiration: "", experience_years: "",
    highest_education: "", school_graduated: "", major: "", certifications: "",
    username: "", email: "", password: "", password_confirmation: "",
    profile_photo: null, prc_id: null, government_id: null, resume: null, certificates: null,
  });

  useEffect(() => {
    if (isRegisterModalOpen) {
      setStep(0);
      setSuccess(false);
      setError("");
      setFieldErrors({});
    }
  }, [isRegisterModalOpen]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRegisterModal();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [closeRegisterModal]);

  const updateField = (name: string, value: string | File | null) => {
    setForm(prev => ({ ...prev, [name]: value }));
    setFieldErrors(prev => ({ ...prev, [name]: "" }));
  };

  const validateStep = () => {
    const errors: Record<string, string> = {};
    if (step === 0) {
      if (!(form.first_name as string).trim()) errors.first_name = "First name is required.";
      if (!(form.last_name as string).trim()) errors.last_name = "Last name is required.";
    }
    if (step === 3) {
      if (!(form.username as string).trim()) errors.username = "Username is required.";
      if (!(form.email as string).trim()) errors.email = "Email is required.";
      if (!(form.password as string).trim()) errors.password = "Password is required.";
      else if ((form.password as string).length < 8) errors.password = "Password must be at least 8 characters.";
      if (form.password !== form.password_confirmation) errors.password_confirmation = "Passwords do not match.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep()) return;
    setStep(s => Math.min(s + 1, STEPS.length - 1));
    modalRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBack = () => {
    setStep(s => Math.max(s - 1, 0));
    modalRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;
    setLoading(true);
    setError("");
    try {
      const formData = new window.FormData();
      Object.entries(form).forEach(([key, value]) => {
        if (value instanceof File) {
          formData.append(key, value);
        } else if (value !== null && value !== "") {
          formData.append(key, value as string);
        }
      });
      await authService.register(formData);
      setSuccess(true);
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } };
      if (axiosError.response?.data?.errors) {
        const serverErrors: Record<string, string> = {};
        Object.entries(axiosError.response.data.errors).forEach(([k, v]) => {
          serverErrors[k] = Array.isArray(v) ? v[0] : String(v);
        });
        setFieldErrors(serverErrors);
        setError("Please fix the errors below.");
      } else if (axiosError.response?.data?.message) {
        setError(axiosError.response.data.message);
      } else {
        setError("An unexpected error occurred.");
      }
    } finally {
      setLoading(false);
    }
  };

  const switchToLogin = () => {
    closeRegisterModal();
    openLoginModal();
  };

  if (!isRegisterModalOpen) return null;

  // Input helpers
  const inputClass = (name: string) => `w-full bg-white/5 border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:bg-white/10 transition-all placeholder-slate-600 ${
    fieldErrors[name] ? "border-red-500/50 focus:border-red-500" : "border-white/10 focus:border-cyan-500/50"
  }`;
  const labelClass = "text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block";
  const errorText = (name: string) => fieldErrors[name] ? <p className="text-red-400 text-xs mt-1">{fieldErrors[name]}</p> : null;

  const renderStep = () => {
    switch (step) {
      case 0: return (
        <div className="grid grid-cols-2 gap-x-5 gap-y-4">
          <div><label className={labelClass}>First Name *</label><input className={inputClass("first_name")} value={form.first_name as string} onChange={e => updateField("first_name", e.target.value)} placeholder="Jane" />{errorText("first_name")}</div>
          <div><label className={labelClass}>Middle Name</label><input className={inputClass("middle_name")} value={form.middle_name as string} onChange={e => updateField("middle_name", e.target.value)} placeholder="M." /></div>
          <div><label className={labelClass}>Last Name *</label><input className={inputClass("last_name")} value={form.last_name as string} onChange={e => updateField("last_name", e.target.value)} placeholder="Doe" />{errorText("last_name")}</div>
          <div><label className={labelClass}>Suffix</label><input className={inputClass("suffix")} value={form.suffix as string} onChange={e => updateField("suffix", e.target.value)} placeholder="Jr., Sr., III" /></div>
          <div><label className={labelClass}>Gender</label>
            <select className={inputClass("gender")} value={form.gender as string} onChange={e => updateField("gender", e.target.value)}>
              <option value="" className="bg-slate-900">Select</option>
              <option value="Male" className="bg-slate-900">Male</option>
              <option value="Female" className="bg-slate-900">Female</option>
              <option value="Other" className="bg-slate-900">Other</option>
            </select></div>
          <div><label className={labelClass}>Date of Birth</label><input type="date" className={inputClass("date_of_birth")} value={form.date_of_birth as string} onChange={e => updateField("date_of_birth", e.target.value)} /></div>
          <div><label className={labelClass}>Civil Status</label>
            <select className={inputClass("civil_status")} value={form.civil_status as string} onChange={e => updateField("civil_status", e.target.value)}>
              <option value="" className="bg-slate-900">Select</option>
              <option value="Single" className="bg-slate-900">Single</option>
              <option value="Married" className="bg-slate-900">Married</option>
              <option value="Widowed" className="bg-slate-900">Widowed</option>
              <option value="Separated" className="bg-slate-900">Separated</option>
            </select></div>
          <div><label className={labelClass}>Nationality</label><input className={inputClass("nationality")} value={form.nationality as string} onChange={e => updateField("nationality", e.target.value)} placeholder="Filipino" /></div>
          <div className="col-span-2"><label className={labelClass}>Complete Address</label><input className={inputClass("address")} value={form.address as string} onChange={e => updateField("address", e.target.value)} placeholder="Street, Brgy, City, Province" /></div>
          <div><label className={labelClass}>Contact Number</label><input className={inputClass("contact_number")} value={form.contact_number as string} onChange={e => updateField("contact_number", e.target.value)} placeholder="+63 917 123 4567" /></div>
          <div><label className={labelClass}>Personal Email</label><input type="email" className={inputClass("personal_email")} value={form.personal_email as string} onChange={e => updateField("personal_email", e.target.value)} placeholder="jane@gmail.com" /></div>
        </div>
      );
      case 1: return (
        <div className="grid grid-cols-2 gap-x-5 gap-y-4">
          <div className="col-span-2 p-4 rounded-xl bg-cyan-500/5 border border-cyan-500/20 mb-2">
            <p className="text-sm text-cyan-400">Employee ID will be automatically generated upon registration.</p>
          </div>
          <div><label className={labelClass}>Teacher ID</label><input className={inputClass("teacher_id")} value={form.teacher_id as string} onChange={e => updateField("teacher_id", e.target.value)} placeholder="T-00001" /></div>
          <div><label className={labelClass}>Department</label><input className={inputClass("department")} value={form.department as string} onChange={e => updateField("department", e.target.value)} placeholder="Science" /></div>
          <div><label className={labelClass}>Position</label><input className={inputClass("position")} value={form.position as string} onChange={e => updateField("position", e.target.value)} placeholder="Teacher I" /></div>
          <div><label className={labelClass}>Employment Status</label>
            <select className={inputClass("employment_status")} value={form.employment_status as string} onChange={e => updateField("employment_status", e.target.value)}>
              <option value="" className="bg-slate-900">Select</option>
              <option value="Regular" className="bg-slate-900">Regular</option>
              <option value="Probationary" className="bg-slate-900">Probationary</option>
              <option value="Contractual" className="bg-slate-900">Contractual</option>
              <option value="Part-time" className="bg-slate-900">Part-time</option>
            </select></div>
          <div><label className={labelClass}>Date Hired</label><input type="date" className={inputClass("date_hired")} value={form.date_hired as string} onChange={e => updateField("date_hired", e.target.value)} /></div>
          <div><label className={labelClass}>Advisory Class</label><input className={inputClass("advisory_class")} value={form.advisory_class as string} onChange={e => updateField("advisory_class", e.target.value)} placeholder="Grade 10 - Einstein" /></div>
          <div className="col-span-2"><label className={labelClass}>Subject Specialization</label><input className={inputClass("subject_specialization")} value={form.subject_specialization as string} onChange={e => updateField("subject_specialization", e.target.value)} placeholder="Mathematics, Science" /></div>
        </div>
      );
      case 2: return (
        <div className="grid grid-cols-2 gap-x-5 gap-y-4">
          <div><label className={labelClass}>PRC License Number</label><input className={inputClass("prc_license")} value={form.prc_license as string} onChange={e => updateField("prc_license", e.target.value)} placeholder="0012345" /></div>
          <div><label className={labelClass}>PRC Expiration Date</label><input type="date" className={inputClass("prc_expiration")} value={form.prc_expiration as string} onChange={e => updateField("prc_expiration", e.target.value)} /></div>
          <div><label className={labelClass}>Years of Experience</label><input type="number" className={inputClass("experience_years")} value={form.experience_years as string} onChange={e => updateField("experience_years", e.target.value)} placeholder="5" /></div>
          <div><label className={labelClass}>Highest Education</label>
            <select className={inputClass("highest_education")} value={form.highest_education as string} onChange={e => updateField("highest_education", e.target.value)}>
              <option value="" className="bg-slate-900">Select</option>
              <option value="Bachelor's Degree" className="bg-slate-900">Bachelor&apos;s Degree</option>
              <option value="Master's Degree" className="bg-slate-900">Master&apos;s Degree</option>
              <option value="Doctorate" className="bg-slate-900">Doctorate</option>
            </select></div>
          <div><label className={labelClass}>School Graduated</label><input className={inputClass("school_graduated")} value={form.school_graduated as string} onChange={e => updateField("school_graduated", e.target.value)} placeholder="University of ..." /></div>
          <div><label className={labelClass}>Major</label><input className={inputClass("major")} value={form.major as string} onChange={e => updateField("major", e.target.value)} placeholder="Secondary Education" /></div>
          <div className="col-span-2"><label className={labelClass}>Certifications</label><textarea className={`${inputClass("certifications")} resize-none h-24`} value={form.certifications as string} onChange={e => updateField("certifications", e.target.value)} placeholder="List your certifications, separated by commas..." /></div>
        </div>
      );
      case 3: return (
        <div className="grid grid-cols-2 gap-x-5 gap-y-4">
          <div><label className={labelClass}>Username *</label><input className={inputClass("username")} value={form.username as string} onChange={e => updateField("username", e.target.value)} placeholder="janedoe" />{errorText("username")}</div>
          <div><label className={labelClass}>Official Email *</label><input type="email" className={inputClass("email")} value={form.email as string} onChange={e => updateField("email", e.target.value)} placeholder="jane@school.edu" />{errorText("email")}</div>
          <div>
            <label className={labelClass}>Password *</label>
            <div className="relative">
              <input type={showPassword ? "text" : "password"} className={inputClass("password")} value={form.password as string} onChange={e => updateField("password", e.target.value)} placeholder="Min 8 characters" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200">
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {errorText("password")}
          </div>
          <div>
            <label className={labelClass}>Confirm Password *</label>
            <div className="relative">
              <input type={showConfirmPassword ? "text" : "password"} className={inputClass("password_confirmation")} value={form.password_confirmation as string} onChange={e => updateField("password_confirmation", e.target.value)} placeholder="Re-enter password" />
              <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200">
                {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {errorText("password_confirmation")}
          </div>
        </div>
      );
      case 4: return (
        <div className="grid grid-cols-2 gap-x-5 gap-y-5">
          {[
            { name: "profile_photo", label: "Profile Picture", accept: "image/*" },
            { name: "prc_id", label: "PRC ID", accept: "image/*,.pdf" },
            { name: "government_id", label: "Government ID", accept: "image/*,.pdf" },
            { name: "resume", label: "Resume / CV", accept: ".pdf,.doc,.docx" },
            { name: "certificates", label: "Certificates", accept: "image/*,.pdf" },
          ].map(({ name, label, accept }) => (
            <div key={name} className={name === "resume" ? "col-span-2" : ""}>
              <label className={labelClass}>{label}</label>
              <label className="flex items-center justify-center gap-3 p-5 rounded-xl border-2 border-dashed border-white/10 bg-white/[0.02] cursor-pointer hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all">
                <Upload size={20} className="text-slate-500" />
                <span className="text-sm text-slate-400 truncate">
                  {form[name] instanceof File ? (form[name] as File).name : "Choose file..."}
                </span>
                <input type="file" accept={accept} className="hidden" onChange={e => updateField(name, e.target.files?.[0] || null)} />
              </label>
            </div>
          ))}
        </div>
      );
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" onClick={e => { if (e.target === e.currentTarget) closeRegisterModal(); }}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md animate-fade-in-up" style={{ animationDuration: '0.2s' }} />

      <div ref={modalRef} className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto glass-panel rounded-3xl p-8 animate-fade-in-up" style={{ animationDuration: '0.3s' }}>
        <button onClick={closeRegisterModal} className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:border-white/30 transition-all z-10">
          <X size={16} />
        </button>

        {success ? (
          <div className="flex flex-col items-center justify-center text-center py-12 animate-fade-in-up" style={{ animationDuration: '0.3s' }}>
            <div className="w-20 h-20 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center mb-6 shadow-[0_0_25px_rgba(34,197,94,0.3)]">
              <CheckCircle2 size={40} className="text-green-400" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-3">Registration Successful!</h3>
            <p className="text-slate-400 mb-8 max-w-sm">Your teacher account has been created and is pending approval by an Administrator Officer. You will be notified once approved.</p>
            <button onClick={switchToLogin} className="btn-primary px-8 py-3 rounded-xl font-semibold text-sm">Go to Sign In</button>
          </div>
        ) : (
          <>
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-white mb-1">Teacher Registration</h2>
              <p className="text-slate-400 text-sm">Create your teacher account</p>
            </div>

            {/* Step indicators */}
            <div className="flex items-center gap-2 mb-8 px-4">
              {STEPS.map((s, i) => (
                <div key={s} className="flex-1 flex items-center gap-2">
                  <button
                    onClick={() => { if (i < step) setStep(i); }}
                    className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center border transition-all flex-shrink-0 ${
                      i < step
                        ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-400"
                        : i === step
                          ? "bg-cyan-500 border-cyan-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.5)]"
                          : "bg-white/5 border-white/10 text-slate-500"
                    }`}
                  >
                    {i < step ? "✓" : i + 1}
                  </button>
                  <span className={`text-xs font-medium hidden sm:block ${i === step ? "text-cyan-400" : "text-slate-500"}`}>{s}</span>
                  {i < STEPS.length - 1 && <div className={`flex-1 h-0.5 rounded-full ${i < step ? "bg-cyan-500/50" : "bg-white/5"}`} />}
                </div>
              ))}
            </div>

            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-3">
                <AlertCircle size={18} className="flex-shrink-0" />
                {error}
              </div>
            )}

            {/* Step content */}
            <div className="min-h-[280px]">{renderStep()}</div>

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/10">
              {step > 0 ? (
                <button onClick={handleBack} className="btn-secondary flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold">
                  <ChevronLeft size={16} /> Back
                </button>
              ) : (
                <p className="text-sm text-slate-400">Already have an account? <button onClick={switchToLogin} className="text-cyan-400 hover:text-cyan-300 font-semibold transition-colors">Sign In</button></p>
              )}

              {step < STEPS.length - 1 ? (
                <button onClick={handleNext} className="btn-primary flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold">
                  Next <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="btn-primary flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-semibold disabled:opacity-60"
                >
                  {loading ? <Loader2 size={18} className="animate-spin" /> : <><UserPlus size={18} /> Submit Registration</>}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
