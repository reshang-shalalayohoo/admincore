"use client";
import { useEffect, useState } from "react";
import { User, Camera, KeyRound, Activity, Loader2, CheckCircle2 } from "lucide-react";
import api from "@/services/api";

interface Profile { id: number; first_name: string; last_name: string; email: string; username: string; role: string; contact_number: string; address: string; personal_email: string; gender: string; date_of_birth: string; civil_status: string; nationality: string; profile_photo: string | null; department: string; position: string; employee_id: string; }
interface Log { id: number; action: string; module: string; description: string; created_at: string; }

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"info" | "security" | "activity">("info");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState<Record<string, string>>({});
  const [pwForm, setPwForm] = useState({ current_password: "", password: "", password_confirmation: "" });

  useEffect(() => {
    api.get("/profile").then(r => { setProfile(r.data); setForm({ first_name: r.data.first_name || "", last_name: r.data.last_name || "", contact_number: r.data.contact_number || "", address: r.data.address || "", personal_email: r.data.personal_email || "", gender: r.data.gender || "", date_of_birth: r.data.date_of_birth?.slice(0,10) || "", civil_status: r.data.civil_status || "", nationality: r.data.nationality || "" }); setLoading(false); }).catch(() => setLoading(false));
    api.get("/profile/activity").then(r => setLogs(r.data.data || [])).catch(() => {});
  }, []);

  const handleUpdate = async () => {
    setSaving(true); setMsg("");
    try { const r = await api.put("/profile", form); setProfile(r.data); setEditing(false); setMsg("Profile updated!"); setTimeout(() => setMsg(""), 3000); } catch {}
    setSaving(false);
  };

  const handlePasswordChange = async () => {
    setSaving(true); setMsg("");
    try { await api.post("/profile/password", pwForm); setPwForm({ current_password: "", password: "", password_confirmation: "" }); setMsg("Password changed!"); setTimeout(() => setMsg(""), 3000); } catch (e: unknown) { setMsg((e as { response?: { data?: { message?: string } } })?.response?.data?.message || "Error"); }
    setSaving(false);
  };

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData(); fd.append("photo", file);
    try { const r = await api.post("/profile/photo", fd); setProfile(p => p ? { ...p, profile_photo: r.data.path } : p); } catch {}
  };

  if (loading) return <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>;
  if (!profile) return <div className="text-center py-16 text-slate-400">Failed to load profile.</div>;

  const F = ({ label, name, type = "text" }: { label: string; name: string; type?: string }) => (
    <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">{label}</label>
    {editing ? <input type={type} value={form[name] || ""} onChange={e => setForm({...form, [name]: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500" /> : <p className="text-sm font-medium text-slate-700 dark:text-slate-200 py-2">{form[name] || "—"}</p>}</div>
  );

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3"><User className="text-blue-600" size={26} /> My Profile</h2>

      {msg && <div className="flex items-center gap-2 p-3 rounded-xl bg-green-50 dark:bg-green-900/20 text-green-600 text-sm font-medium"><CheckCircle2 size={16} /> {msg}</div>}

      {/* Header Card */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700">
        <div className="flex items-center gap-5">
          <div className="relative">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-2xl font-bold overflow-hidden">
              {profile.profile_photo ? <img src={`http://127.0.0.1:8000/storage/${profile.profile_photo}`} alt="" className="w-full h-full object-cover" /> : `${profile.first_name[0]}${profile.last_name[0]}`}
            </div>
            <label className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center cursor-pointer hover:bg-blue-700 transition-colors"><Camera size={12} className="text-white" /><input type="file" accept="image/*" onChange={handlePhoto} className="hidden" /></label>
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800 dark:text-white">{profile.first_name} {profile.last_name}</h3>
            <p className="text-sm text-slate-400">@{profile.username} · {profile.role}</p>
            <p className="text-xs text-slate-400 mt-1">{profile.department} · {profile.position} · {profile.employee_id}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-700 rounded-xl p-1 w-fit">
        {(["info", "security", "activity"] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`px-5 py-2 rounded-lg text-sm font-medium capitalize transition-all ${tab === t ? "bg-white dark:bg-slate-800 shadow-sm text-blue-600" : "text-slate-500"}`}>{t === "info" ? "Personal Info" : t === "security" ? "Security" : "Activity"}</button>)}
      </div>

      {tab === "info" && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800 dark:text-white">Personal Information</h3>
            {!editing ? <button onClick={() => setEditing(true)} className="text-sm text-blue-600 font-medium hover:underline">Edit</button>
              : <div className="flex gap-2"><button onClick={() => setEditing(false)} className="text-sm text-slate-500 hover:underline">Cancel</button><button onClick={handleUpdate} disabled={saving} className="text-sm text-blue-600 font-medium hover:underline flex items-center gap-1">{saving && <Loader2 size={14} className="animate-spin" />}Save</button></div>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="First Name" name="first_name" /><F label="Last Name" name="last_name" />
            <F label="Gender" name="gender" /><F label="Date of Birth" name="date_of_birth" type="date" />
            <F label="Civil Status" name="civil_status" /><F label="Nationality" name="nationality" />
            <F label="Contact Number" name="contact_number" /><F label="Personal Email" name="personal_email" />
            <div className="col-span-2"><F label="Address" name="address" /></div>
          </div>
        </div>
      )}

      {tab === "security" && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700 max-w-md">
          <h3 className="font-bold text-slate-800 dark:text-white mb-6">Change Password</h3>
          <div className="space-y-4">
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Current Password</label><input type="password" value={pwForm.current_password} onChange={e => setPwForm({...pwForm, current_password: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm" /></div>
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">New Password</label><input type="password" value={pwForm.password} onChange={e => setPwForm({...pwForm, password: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm" /></div>
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Confirm Password</label><input type="password" value={pwForm.password_confirmation} onChange={e => setPwForm({...pwForm, password_confirmation: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm" /></div>
          </div>
          <button onClick={handlePasswordChange} disabled={saving} className="mt-6 px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 disabled:opacity-50 flex items-center gap-2">{saving && <Loader2 size={14} className="animate-spin" />}<KeyRound size={16} />Change Password</button>
        </div>
      )}

      {tab === "activity" && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-slate-50 dark:bg-slate-700/50 border-b">{["Action","Module","Description","Time"].map(h=><th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">{logs.map(l=>(
            <tr key={l.id}><td className="px-4 py-3"><span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/30 font-medium">{l.action}</span></td><td className="px-4 py-3 text-slate-500">{l.module}</td><td className="px-4 py-3 text-slate-500">{l.description}</td><td className="px-4 py-3 text-xs text-slate-400">{new Date(l.created_at).toLocaleString()}</td></tr>
          ))}</tbody></table></div>
        </div>
      )}
    </div>
  );
}
