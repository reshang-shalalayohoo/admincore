"use client";
import { useEffect, useState, useCallback } from "react";
import { FolderOpen, Plus, Search, File, Folder, Edit3, Trash2, Download, Eye, X, Loader2, ChevronDown, Lock, Globe, Users as UsersIcon } from "lucide-react";
import api from "@/services/api";

interface Doc { id: number; title: string; content: string | null; file_path: string | null; file_type: string | null; file_size: number; category: string; visibility: string; status: string; version: number; created_at: string; updated_at: string; user?: { first_name: string; last_name: string }; folder?: { name: string } | null; }
interface DocFolder { id: number; name: string; color: string; documents_count: number; }

const CATEGORIES = ["General", "Policy", "Form", "Template", "Report", "Contract"];

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Doc[]>([]);
  const [folders, setFolders] = useState<DocFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [folderFilter, setFolderFilter] = useState<number | "">("");
  const [showCreate, setShowCreate] = useState(false);
  const [showFolderCreate, setShowFolderCreate] = useState(false);
  const [viewDoc, setViewDoc] = useState<Doc | null>(null);
  const [editing, setEditing] = useState<Doc | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: "", content: "", category: "General", visibility: "Private", folder_id: "" });
  const [folderName, setFolderName] = useState("");

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    try {
      const p: Record<string, string | number> = {};
      if (search) p.search = search;
      if (catFilter) p.category = catFilter;
      if (folderFilter) p.folder_id = folderFilter;
      const res = await api.get("/documents", { params: p });
      setDocuments(res.data.data || []);
    } catch {}
    setLoading(false);
  }, [search, catFilter, folderFilter]);

  const fetchFolders = async () => { try { const r = await api.get("/document-folders"); setFolders(r.data); } catch {} };
  useEffect(() => { fetchDocs(); fetchFolders(); }, [fetchDocs]);

  const openCreate = () => { setEditing(null); setForm({ title: "", content: "", category: "General", visibility: "Private", folder_id: "" }); setShowCreate(true); };
  const openEdit = (d: Doc) => { setEditing(d); setForm({ title: d.title, content: d.content || "", category: d.category, visibility: d.visibility, folder_id: d.folder?.name ? String(folders.find(f => f.name === d.folder?.name)?.id || "") : "" }); setShowCreate(true); };

  const handleSave = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const payload = { ...form, folder_id: form.folder_id || null };
      if (editing) await api.put(`/documents/${editing.id}`, payload);
      else await api.post("/documents", payload);
      setShowCreate(false); fetchDocs();
    } catch {}
    setSaving(false);
  };

  const handleDelete = async (id: number) => { await api.delete(`/documents/${id}`); setDeleteId(null); fetchDocs(); };
  const createFolder = async () => { if (!folderName.trim()) return; await api.post("/document-folders", { name: folderName }); setShowFolderCreate(false); setFolderName(""); fetchFolders(); };

  const visIcon = (v: string) => v === "Private" ? <Lock size={12} className="text-slate-400" /> : v === "Public" ? <Globe size={12} className="text-green-500" /> : <UsersIcon size={12} className="text-blue-500" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3"><FolderOpen className="text-blue-600" size={26} /> Documents</h2><p className="text-sm text-slate-400 mt-1">Manage documents, folders, and files.</p></div>
        <div className="flex gap-2">
          <button onClick={() => { setFolderName(""); setShowFolderCreate(true); }} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50"><Folder size={16} /> New Folder</button>
          <button onClick={openCreate} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg transition-all"><Plus size={16} /> New Document</button>
        </div>
      </div>

      {/* Folders */}
      {folders.length > 0 && <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <button onClick={() => setFolderFilter("")} className={`p-3 rounded-xl border text-center transition-all ${!folderFilter ? "bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800" : "bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50"}`}>
          <FolderOpen size={20} className="mx-auto mb-1 text-blue-500" /><p className="text-xs font-medium text-slate-600 dark:text-slate-300">All Documents</p>
        </button>
        {folders.map(f => (
          <button key={f.id} onClick={() => setFolderFilter(f.id)} className={`p-3 rounded-xl border text-center transition-all ${folderFilter === f.id ? "bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800" : "bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50"}`}>
            <Folder size={20} className="mx-auto mb-1" style={{ color: f.color }} /><p className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">{f.name}</p><p className="text-[10px] text-slate-400">{f.documents_count} file(s)</p>
          </button>
        ))}
      </div>}

      <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search documents..." className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200" /></div>
        <div className="relative"><select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="pl-4 pr-8 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm appearance-none text-slate-700 dark:text-slate-200"><option value="">All Categories</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select><ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" /></div>
      </div>

      {loading ? <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div> : documents.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-16 border text-center"><FolderOpen size={48} className="mx-auto text-slate-300 mb-4" /><h3 className="text-lg font-semibold text-slate-500 mb-1">No documents found</h3></div>
      ) : (
        <div className="grid gap-3">{documents.map(d => (
          <div key={d.id} className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center flex-shrink-0"><File size={18} className="text-blue-500" /></div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-700 dark:text-slate-200 truncate">{d.title}</h3>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/30 font-medium">{d.category}</span>
                    <span className="flex items-center gap-1 text-xs text-slate-400">{visIcon(d.visibility)} {d.visibility}</span>
                    {d.folder && <span className="text-xs text-slate-400">📁 {d.folder.name}</span>}
                    <span className="text-xs text-slate-400">v{d.version}</span>
                    <span className="text-xs text-slate-400">{new Date(d.updated_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-1">
                <button onClick={() => setViewDoc(d)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><Eye size={15} className="text-slate-400" /></button>
                <button onClick={() => openEdit(d)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><Edit3 size={15} className="text-slate-400" /></button>
                <button onClick={() => setDeleteId(d.id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"><Trash2 size={15} className="text-red-400" /></button>
              </div>
            </div>
          </div>
        ))}</div>
      )}

      {/* View Document */}
      {viewDoc && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setViewDoc(null)}><div className="absolute inset-0 bg-black/40 backdrop-blur-sm" /><div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-2xl w-full shadow-2xl border max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <button onClick={() => setViewDoc(null)} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100"><X size={16} /></button>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">{viewDoc.title}</h2>
        <p className="text-xs text-slate-400 mb-6">{viewDoc.category} · {viewDoc.visibility} · Version {viewDoc.version} · By {viewDoc.user?.first_name} {viewDoc.user?.last_name}</p>
        {viewDoc.content && <div className="prose dark:prose-invert max-w-none text-sm" dangerouslySetInnerHTML={{ __html: viewDoc.content }} />}
      </div></div>)}

      {/* Create/Edit Modal */}
      {showCreate && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowCreate(false)}><div className="absolute inset-0 bg-black/40 backdrop-blur-sm" /><div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-2xl w-full shadow-2xl border max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <button onClick={() => setShowCreate(false)} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100"><X size={16} /></button>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-6">{editing ? "Edit Document" : "New Document"}</h2>
        <div className="space-y-4">
          <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Title</label><input value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm" /></div>
          <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Content (HTML)</label><textarea value={form.content} onChange={e => setForm({...form, content: e.target.value})} rows={10} className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm font-mono resize-none" /></div>
          <div className="grid grid-cols-3 gap-4">
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Category</label><select value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm">{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></div>
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Visibility</label><select value={form.visibility} onChange={e => setForm({...form, visibility: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm"><option>Private</option><option>Public</option><option>Shared</option></select></div>
            <div><label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Folder</label><select value={form.folder_id} onChange={e => setForm({...form, folder_id: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm"><option value="">None</option>{folders.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></div>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100 dark:border-slate-700">
          <button onClick={() => setShowCreate(false)} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 disabled:opacity-50 flex items-center gap-2">{saving && <Loader2 size={16} className="animate-spin" />}{editing ? "Update" : "Create"}</button>
        </div>
      </div></div>)}

      {/* New Folder Modal */}
      {showFolderCreate && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowFolderCreate(false)}><div className="absolute inset-0 bg-black/40 backdrop-blur-sm" /><div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-sm w-full shadow-2xl border" onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">New Folder</h3>
        <input value={folderName} onChange={e => setFolderName(e.target.value)} placeholder="Folder name" className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm mb-4" />
        <div className="flex gap-3"><button onClick={() => setShowFolderCreate(false)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-600">Cancel</button><button onClick={createFolder} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600">Create</button></div>
      </div></div>)}

      {/* Delete Confirm */}
      {deleteId && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setDeleteId(null)}><div className="absolute inset-0 bg-black/40 backdrop-blur-sm" /><div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-sm w-full shadow-2xl border text-center" onClick={e => e.stopPropagation()}>
        <Trash2 size={40} className="mx-auto text-red-400 mb-4" /><h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">Delete Document?</h3>
        <div className="flex gap-3 mt-6"><button onClick={() => setDeleteId(null)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-600">Cancel</button><button onClick={() => handleDelete(deleteId)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-500">Delete</button></div>
      </div></div>)}
    </div>
  );
}
