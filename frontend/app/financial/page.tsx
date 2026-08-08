"use client";
import { useEffect, useState } from "react";
import { TrendingUp, Edit3, X, Loader2, DollarSign } from "lucide-react";
import api from "@/services/api";

interface SalComp { id: number; user_id: number; basic_salary: number; allowance_pera: number; allowance_clothing: number; allowance_subsistence: number; allowance_transportation: number; deduction_tax: number; deduction_gsis: number; deduction_pagibig: number; deduction_philhealth: number; deduction_loans: number; net_pay: number; user?: { id: number; first_name: string; last_name: string; employee_id: string; department: string; position: string }; }

export default function FinancialPage() {
  const [components, setComponents] = useState<SalComp[]>([]);
  const [loading, setLoading] = useState(true);
  const [editModal, setEditModal] = useState<SalComp | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Record<string, number>>({});

  useEffect(() => { api.get("/payroll/salary-components").then(r => { setComponents(r.data); setLoading(false); }).catch(() => setLoading(false)); }, []);

  const openEdit = (sc: SalComp) => {
    setEditModal(sc);
    setForm({
      basic_salary: sc.basic_salary, allowance_pera: sc.allowance_pera, allowance_clothing: sc.allowance_clothing,
      allowance_subsistence: sc.allowance_subsistence, allowance_transportation: sc.allowance_transportation,
      deduction_tax: sc.deduction_tax, deduction_gsis: sc.deduction_gsis, deduction_pagibig: sc.deduction_pagibig,
      deduction_philhealth: sc.deduction_philhealth, deduction_loans: sc.deduction_loans,
    });
  };

  const handleSave = async () => {
    if (!editModal) return;
    setSaving(true);
    try {
      await api.put(`/payroll/salary/${editModal.user_id}`, form);
      const res = await api.get("/payroll/salary-components");
      setComponents(res.data);
      setEditModal(null);
    } catch {}
    setSaving(false);
  };

  const totalAllow = form.allowance_pera + form.allowance_clothing + (form.allowance_subsistence || 0) + (form.allowance_transportation || 0);
  const totalDeduct = form.deduction_tax + form.deduction_gsis + form.deduction_pagibig + form.deduction_philhealth + (form.deduction_loans || 0);
  const netPay = (form.basic_salary || 0) + totalAllow - totalDeduct;

  const F = ({ label, name }: { label: string; name: string }) => (
    <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">{label}</label><input type="number" value={form[name] || 0} onChange={e => setForm({ ...form, [name]: Number(e.target.value) })} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500" /></div>
  );

  return (
    <div className="space-y-6">
      <div><h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3"><TrendingUp className="text-blue-600" size={26} /> Financial Management</h2><p className="text-sm text-slate-400 mt-1">Manage salary components, allowances, and deductions.</p></div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Total Monthly Payroll", value: components.reduce((s, c) => s + Number(c.net_pay), 0), color: "bg-blue-500" },
          { label: "Avg. Basic Salary", value: components.length ? components.reduce((s, c) => s + Number(c.basic_salary), 0) / components.length : 0, color: "bg-green-500" },
          { label: "Total Employees", value: components.length, color: "bg-violet-500", isCurrency: false },
        ].map(s => (
          <div key={s.label} className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700">
            <div className={`w-10 h-10 ${s.color} rounded-xl flex items-center justify-center mb-3`}><DollarSign className="text-white" size={18} /></div>
            <p className="text-2xl font-bold text-slate-800 dark:text-white">{s.isCurrency === false ? s.value : `₱${Number(s.value).toLocaleString(undefined, { maximumFractionDigits: 0 })}`}</p>
            <p className="text-sm text-slate-400 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {loading ? <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div> : (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">{["Employee","Basic Salary","PERA","Clothing","Tax","GSIS","Pag-IBIG","PhilHealth","Net Pay",""].map(h=><th key={h} className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase whitespace-nowrap">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">{components.map(c=>(
            <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
              <td className="px-3 py-3"><p className="font-medium text-slate-700 dark:text-slate-200">{c.user?.first_name} {c.user?.last_name}</p><p className="text-xs text-slate-400">{c.user?.department}</p></td>
              <td className="px-3 py-3 text-slate-600 dark:text-slate-300">₱{Number(c.basic_salary).toLocaleString()}</td>
              <td className="px-3 py-3 text-green-600">₱{Number(c.allowance_pera).toLocaleString()}</td>
              <td className="px-3 py-3 text-green-600">₱{Number(c.allowance_clothing).toLocaleString()}</td>
              <td className="px-3 py-3 text-red-500">₱{Number(c.deduction_tax).toLocaleString()}</td>
              <td className="px-3 py-3 text-red-500">₱{Number(c.deduction_gsis).toLocaleString()}</td>
              <td className="px-3 py-3 text-red-500">₱{Number(c.deduction_pagibig).toLocaleString()}</td>
              <td className="px-3 py-3 text-red-500">₱{Number(c.deduction_philhealth).toLocaleString()}</td>
              <td className="px-3 py-3 font-bold text-blue-600">₱{Number(c.net_pay).toLocaleString()}</td>
              <td className="px-3 py-3"><button onClick={() => openEdit(c)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><Edit3 size={14} className="text-slate-400" /></button></td>
            </tr>
          ))}</tbody></table></div>
        </div>
      )}

      {/* Edit Modal */}
      {editModal && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setEditModal(null)}><div className="absolute inset-0 bg-black/40 backdrop-blur-sm" /><div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-2xl w-full shadow-2xl border max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <button onClick={() => setEditModal(null)} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100"><X size={16} /></button>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-1">Salary Adjustment</h2>
        <p className="text-sm text-slate-400 mb-6">{editModal.user?.first_name} {editModal.user?.last_name} — {editModal.user?.position}</p>
        <div className="space-y-4">
          <F label="Basic Salary" name="basic_salary" />
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider pt-2">Allowances</p>
          <div className="grid grid-cols-2 gap-4"><F label="PERA" name="allowance_pera" /><F label="Clothing" name="allowance_clothing" /><F label="Subsistence" name="allowance_subsistence" /><F label="Transportation" name="allowance_transportation" /></div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider pt-2">Deductions</p>
          <div className="grid grid-cols-2 gap-4"><F label="Tax" name="deduction_tax" /><F label="GSIS" name="deduction_gsis" /><F label="Pag-IBIG" name="deduction_pagibig" /><F label="PhilHealth" name="deduction_philhealth" /><F label="Loans" name="deduction_loans" /></div>
          <div className="mt-4 p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800">
            <div className="flex justify-between text-sm"><span className="text-slate-500">Gross Pay</span><span className="font-semibold text-slate-700 dark:text-slate-200">₱{((form.basic_salary || 0) + totalAllow).toLocaleString()}</span></div>
            <div className="flex justify-between text-sm mt-1"><span className="text-slate-500">Total Deductions</span><span className="font-semibold text-red-500">-₱{totalDeduct.toLocaleString()}</span></div>
            <div className="flex justify-between text-base mt-2 pt-2 border-t border-blue-200 dark:border-blue-700"><span className="font-bold text-slate-700 dark:text-white">Net Pay</span><span className="font-bold text-blue-600">₱{netPay.toLocaleString()}</span></div>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100 dark:border-slate-700">
          <button onClick={() => setEditModal(null)} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 disabled:opacity-50 flex items-center gap-2">{saving && <Loader2 size={16} className="animate-spin" />}Save</button>
        </div>
      </div></div>)}
    </div>
  );
}
