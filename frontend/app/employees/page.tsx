"use client";
import { useEffect, useState, useCallback } from "react";
import { Users, Plus, Search, Edit3, Trash2, Archive, Eye, X, Loader2, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import api from "@/services/api";

interface Employee { id: number; first_name: string; last_name: string; middle_name?: string; suffix?: string; email: string; username: string; employee_id: string; department: string; position: string; employment_status: string; account_status: string; monthly_salary: number; gender: string; contact_number: string; address: string; date_hired: string; profile_photo: string | null; civil_status: string; nationality: string; date_of_birth: string; }

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [showView, setShowView] = useState<Employee | null>(null);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const p: Record<string, string | number> = { page, per_page: 10 };
      if (search) p.search = search;
      if (deptFilter) p.department = deptFilter;
      const res = await api.get("/employees", { params: p });
      setEmployees(res.data.data); setLastPage(res.data.last_page); setTotal(res.data.total);
    } catch {}
    setLoading(false);
  }, [search, deptFilter, page]);

  useEffect(() => { fetch(); }, [fetch]);

  const openCreate = () => { setEditing(null); setForm({ first_name: "", last_name: "", email: "", username: "", password: "", department: "", position: "", employment_status: "Regular", monthly_salary: "", gender: "", contact_number: "", role: "Teacher" }); setShowModal(true); };
  const openEdit = (e: Employee) => { setEditing(e); setForm({ first_name: e.first_name, last_name: e.last_name, email: e.email, department: e.department || "", position: e.position || "", employment_status: e.employment_status || "", monthly_salary: String(e.monthly_salary || ""), gender: e.gender || "", contact_number: e.contact_number || "", address: e.address || "" }); setShowModal(true); };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editing) { await api.put(`/employees/${editing.id}`, form); }
      else { await api.post("/employees", form); }
      setShowModal(false); fetch();
    } catch {}
    setSaving(false);
  };

  const handleDelete = async (id: number) => { await api.delete(`/employees/${id}`); setDeleteId(null); fetch(); };

  const F = ({ label, name, type = "text" }: { label: string; name: string; type?: string }) => (
    <div><label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 block">{label}</label>
    <input type={type} value={form[name] || ""} onChange={e => setForm({ ...form, [name]: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500" /></div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3"><Users className="text-blue-600" size={26} /> Employee Records</h2><p className="text-sm text-slate-400 mt-1">{total} total employees</p></div>
        <button onClick={openCreate} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg hover:-translate-y-0.5 transition-all"><Plus size={16} /> Add Employee</button>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search employees..." className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200" /></div>
        <div className="relative"><select value={deptFilter} onChange={e => { setDeptFilter(e.target.value); setPage(1); }} className="pl-4 pr-8 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200 appearance-none"><option value="">All Departments</option>{["Science","Mathematics","English","Filipino","MAPEH","TLE","Social Studies"].map(d=><option key={d}>{d}</option>)}</select><ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" /></div>
      </div>

      {loading ? <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div> : (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">
                {["Employee","Department","Position","Status","Salary","Actions"].map(h=><th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {employees.map(e => (
                  <tr key={e.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">{e.first_name[0]}{e.last_name[0]}</div><div><p className="font-semibold text-slate-700 dark:text-slate-200">{e.first_name} {e.last_name}</p><p className="text-xs text-slate-400">{e.employee_id} · {e.email}</p></div></div></td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{e.department || "—"}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{e.position || "—"}</td>
                    <td className="px-4 py-3"><span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${e.account_status === "Active" ? "bg-green-50 text-green-600 dark:bg-green-900/30" : "bg-amber-50 text-amber-600 dark:bg-amber-900/30"}`}>{e.account_status}</span></td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">₱{Number(e.monthly_salary || 0).toLocaleString()}</td>
                    <td className="px-4 py-3"><div className="flex gap-1">
                      <button onClick={() => setShowView(e)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><Eye size={15} className="text-slate-400" /></button>
                      <button onClick={() => openEdit(e)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><Edit3 size={15} className="text-slate-400" /></button>
                      <button onClick={() => setDeleteId(e.id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"><Trash2 size={15} className="text-red-400" /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-slate-700">
            <span className="text-xs text-slate-400">Page {page} of {lastPage}</span>
            <div className="flex gap-2"><button disabled={page <= 1} onClick={() => setPage(page - 1)} className="p-2 rounded-lg border border-slate-200 dark:border-slate-600 disabled:opacity-30"><ChevronLeft size={14} /></button><button disabled={page >= lastPage} onClick={() => setPage(page + 1)} className="p-2 rounded-lg border border-slate-200 dark:border-slate-600 disabled:opacity-30"><ChevronRight size={14} /></button></div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {showView && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowView(null)}><div className="absolute inset-0 bg-black/40 backdrop-blur-sm" /><div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <button onClick={() => setShowView(null)} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><X size={16} /></button>
        <div className="text-center mb-6"><div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xl font-bold mx-auto mb-3">{showView.first_name[0]}{showView.last_name[0]}</div><h3 className="text-xl font-bold text-slate-800 dark:text-white">{showView.first_name} {showView.last_name}</h3><p className="text-sm text-slate-400">{showView.employee_id}</p></div>
        <div className="grid grid-cols-2 gap-4 text-sm">{[["Email",showView.email],["Department",showView.department],["Position",showView.position],["Status",showView.employment_status],["Salary","₱"+Number(showView.monthly_salary||0).toLocaleString()],["Gender",showView.gender],["Contact",showView.contact_number],["Civil Status",showView.civil_status],["Nationality",showView.nationality],["Date Hired",showView.date_hired?.slice(0,10)]].map(([l,v])=><div key={String(l)}><p className="text-xs text-slate-400 mb-1">{l}</p><p className="font-medium text-slate-700 dark:text-slate-200">{v || "—"}</p></div>)}</div>
      </div></div>)}

      {/* Create/Edit Modal */}
      {showModal && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}><div className="absolute inset-0 bg-black/40 backdrop-blur-sm" /><div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <button onClick={() => setShowModal(false)} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><X size={16} /></button>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-6">{editing ? "Edit Employee" : "Add Employee"}</h2>
        <div className="grid grid-cols-2 gap-4">
          <F label="First Name" name="first_name" /><F label="Last Name" name="last_name" />
          {!editing && <><F label="Email" name="email" /><F label="Username" name="username" /></>}
          {!editing && <F label="Password" name="password" type="password" />}
          <F label="Department" name="department" /><F label="Position" name="position" />
          <div><label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 block">Employment Status</label><select value={form.employment_status || ""} onChange={e => setForm({...form, employment_status: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200"><option>Regular</option><option>Probationary</option><option>Contractual</option><option>Part-time</option></select></div>
          <F label="Monthly Salary" name="monthly_salary" type="number" /><F label="Gender" name="gender" /><F label="Contact Number" name="contact_number" />
          {editing && <div className="col-span-2"><F label="Address" name="address" /></div>}
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100 dark:border-slate-700">
          <button onClick={() => setShowModal(false)} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg disabled:opacity-50 flex items-center gap-2">{saving ? <Loader2 size={16} className="animate-spin" /> : null}{editing ? "Update" : "Create"}</button>
        </div>
      </div></div>)}

      {/* Delete Confirmation */}
      {deleteId && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setDeleteId(null)}><div className="absolute inset-0 bg-black/40 backdrop-blur-sm" /><div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-sm w-full shadow-2xl border text-center" onClick={e => e.stopPropagation()}>
        <Trash2 size={40} className="mx-auto text-red-400 mb-4" /><h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">Delete Employee?</h3><p className="text-sm text-slate-400 mb-6">This cannot be undone.</p>
        <div className="flex gap-3"><button onClick={() => setDeleteId(null)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700">Cancel</button><button onClick={() => handleDelete(deleteId)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600">Delete</button></div>
      </div></div>)}
    </div>
  );
}
