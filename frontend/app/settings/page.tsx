"use client";
import { useEffect, useState } from "react";
import { Settings as SettingsIcon, Save, Loader2, CheckCircle2, Sun, Moon, Shield, Bell, Database, Activity } from "lucide-react";
import api from "@/services/api";
import { useTheme } from "@/components/providers/ThemeProvider";

interface Log { id: number; action: string; module: string; description: string; created_at: string; user?: { first_name: string; last_name: string }; }

export default function SettingsPage() {
  const { theme: currentTheme, setTheme: setAppTheme } = useTheme();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [tab, setTab] = useState<"general" | "logs">("general");

  useEffect(() => {
    Promise.all([
      api.get("/settings").then(r => setSettings(r.data)),
      api.get("/settings/activity-logs").then(r => setLogs(r.data.data || [])),
    ]).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true); setMsg("");
    try { await api.put("/settings", settings); setMsg("Settings saved!"); setTimeout(() => setMsg(""), 3000); } catch {}
    setSaving(false);
  };

  const Toggle = ({ label, desc, settingKey, icon: Icon }: { label: string; desc: string; settingKey: string; icon: typeof Sun }) => (
    <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-700/50">
      <div className="flex items-center gap-3"><Icon size={18} className="text-blue-500" /><div><p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</p><p className="text-xs text-slate-400">{desc}</p></div></div>
      <button onClick={() => setSettings({...settings, [settingKey]: settings[settingKey] === "true" ? "false" : "true"})} className={`w-11 h-6 rounded-full transition-colors relative ${settings[settingKey] === "true" ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-600"}`}>
        <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${settings[settingKey] === "true" ? "translate-x-5" : "translate-x-0.5"}`} />
      </button>
    </div>
  );

  if (loading) return <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3"><SettingsIcon className="text-blue-600" size={26} /> Settings</h2><p className="text-sm text-slate-400 mt-1">System preferences and configuration.</p></div>
        {tab === "general" && <button onClick={handleSave} disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg disabled:opacity-50 transition-all">{saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}Save Changes</button>}
      </div>

      {msg && <div className="flex items-center gap-2 p-3 rounded-xl bg-green-50 dark:bg-green-900/20 text-green-600 text-sm font-medium"><CheckCircle2 size={16} /> {msg}</div>}

      <div className="flex bg-slate-100 dark:bg-slate-700 rounded-xl p-1 w-fit">
        <button onClick={() => setTab("general")} className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${tab === "general" ? "bg-white dark:bg-slate-800 shadow-sm text-blue-600" : "text-slate-500"}`}>General</button>
        <button onClick={() => setTab("logs")} className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${tab === "logs" ? "bg-white dark:bg-slate-800 shadow-sm text-blue-600" : "text-slate-500"}`}><Activity size={14} className="inline mr-1" />Activity Logs</button>
      </div>

      {tab === "general" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700">
            <h3 className="font-bold text-slate-800 dark:text-white mb-5">System</h3>
            <div className="space-y-4">
              <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">System Name</label><input value={settings.system_name || ""} onChange={e => setSettings({...settings, system_name: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200" /></div>
              <Toggle label="Maintenance Mode" desc="Temporarily disable the system" settingKey="maintenance_mode" icon={Shield} />
              <Toggle label="Auto Backup" desc="Automatically backup database daily" settingKey="auto_backup" icon={Database} />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700">
            <h3 className="font-bold text-slate-800 dark:text-white mb-5">Appearance & Notifications</h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Theme</label>
                <div className="flex gap-3">{["light", "dark"].map(t => (
                  <button key={t} onClick={() => { setSettings({...settings, theme: t}); setAppTheme(t as "light" | "dark"); }} className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-medium transition-all capitalize ${currentTheme === t ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-600" : "border-slate-200 dark:border-slate-600 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700"}`}>
                    {t === "light" ? <Sun size={16} /> : <Moon size={16} />} {t}
                  </button>
                ))}</div>
              </div>
              <Toggle label="Email Notifications" desc="Send email for important events" settingKey="email_notifications" icon={Bell} />
            </div>
          </div>
        </div>
      )}

      {tab === "logs" && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-slate-50 dark:bg-slate-700/50 border-b">{["User","Action","Module","Description","Time"].map(h=><th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">{logs.map(l=>(
            <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
              <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{l.user ? `${l.user.first_name} ${l.user.last_name}` : "System"}</td>
              <td className="px-4 py-3"><span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/30 font-medium">{l.action}</span></td>
              <td className="px-4 py-3 text-slate-500">{l.module}</td>
              <td className="px-4 py-3 text-slate-500 max-w-xs truncate">{l.description}</td>
              <td className="px-4 py-3 text-xs text-slate-400">{new Date(l.created_at).toLocaleString()}</td>
            </tr>
          ))}</tbody></table></div>
        </div>
      )}
    </div>
  );
}
