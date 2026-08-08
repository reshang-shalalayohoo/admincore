"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Plus, Search, Filter, Pin, Trash2, Edit3, Archive,
  Eye, Megaphone, Calendar, Globe, Lock, Building2,
  Loader2, X, CheckCircle2, ChevronDown,
} from "lucide-react";
import api from "@/services/api";

interface Announcement {
  id: number;
  title: string;
  body: string;
  category: string;
  visibility: string;
  status: string;
  pinned: boolean;
  event_date: string | null;
  published_at: string | null;
  created_at: string;
  author?: { id: number; first_name: string; last_name: string };
}

const CATEGORIES = ["Meeting", "Seminar", "Training", "Orientation", "Workshop", "General Announcement"];
const STATUSES = ["Draft", "Published", "Archived"];
const VISIBILITIES = ["Public", "Internal", "Department"];

interface FormFields {
  category: string;
  title: string;
  visibility: string;
  status: string;
  pinned: boolean;
  event_date: string;
  // Template parameters
  subject: string;
  date: string;
  time: string;
  venue: string;
  purpose: string;
  agenda: string;
  participants: string;
  instructions: string;
  closing: string;
  signature: string;
}

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [showEditor, setShowEditor] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  // Form state
  const [form, setForm] = useState<FormFields>({
    category: "General Announcement",
    title: "",
    visibility: "Public",
    status: "Draft",
    pinned: false,
    event_date: "",
    subject: "",
    date: "",
    time: "",
    venue: "",
    purpose: "",
    agenda: "",
    participants: "",
    instructions: "",
    closing: "Your prompt attendance is highly appreciated.",
    signature: "Administrative Office",
  });

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (filterCategory !== "All") params.category = filterCategory;
      if (filterStatus !== "All") params.status = filterStatus;
      const res = await api.get("/announcements", { params });
      setAnnouncements(res.data.data || []);
    } catch { /* ignore */ }
    setLoading(false);
  }, [search, filterCategory, filterStatus]);

  useEffect(() => { fetchAnnouncements(); }, [fetchAnnouncements]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      category: "Meeting",
      title: "",
      visibility: "Public",
      status: "Draft",
      pinned: false,
      event_date: "",
      subject: "Staff Meeting",
      date: new Date().toISOString().slice(0, 10),
      time: "10:00 AM",
      venue: "Main Conference Room",
      purpose: "Discuss quarterly performance, scheduling revisions, and operational tasks.",
      agenda: "- Roll Call\n- Performance Review\n- Operations updates\n- Q&A",
      participants: "All Faculty & Administrative staff",
      instructions: "Please come with your respective monthly report outputs.",
      closing: "Your prompt attendance is highly appreciated.",
      signature: "Administrative Office",
    });
    setShowEditor(true);
  };

  const parseBodyText = (body: string, category: string): Partial<FormFields> => {
    const lines = body.split("\n");
    const fields: Partial<FormFields> = {};
    
    const extract = (prefix: string) => {
      const line = lines.find(l => l.toLowerCase().startsWith(prefix.toLowerCase()));
      if (line) {
        return line.substring(prefix.length).trim();
      }
      return "";
    };

    if (category === "Meeting" || category === "Seminar" || category === "Training" || category === "Orientation" || category === "Workshop") {
      fields.subject = extract("Subject:");
      fields.date = extract("Date:");
      fields.time = extract("Time:");
      fields.venue = extract("Venue:");
      fields.purpose = extract("Purpose:");
      fields.agenda = extract("Agenda:").replace(/\\n/g, "\n");
      fields.participants = extract("Participants:");
      fields.instructions = extract("Instructions:");
      fields.closing = extract("Closing:");
      fields.signature = extract("Signature:");
    } else {
      fields.purpose = body;
    }
    return fields;
  };

  const openEdit = (ann: Announcement) => {
    setEditing(ann);
    const parsed = parseBodyText(ann.body, ann.category);
    setForm({
      category: ann.category,
      title: ann.title,
      visibility: ann.visibility,
      status: ann.status,
      pinned: ann.pinned,
      event_date: ann.event_date ? ann.event_date.slice(0, 16) : "",
      subject: parsed.subject || ann.title,
      date: parsed.date || "",
      time: parsed.time || "",
      venue: parsed.venue || "",
      purpose: parsed.purpose || ann.body,
      agenda: parsed.agenda || "",
      participants: parsed.participants || "",
      instructions: parsed.instructions || "",
      closing: parsed.closing || "Please be guided accordingly.",
      signature: parsed.signature || "Administrative Office",
    });
    setShowEditor(true);
  };

  const generateAnnouncementText = (fields: FormFields): string => {
    if (fields.category === "General Announcement") {
      return fields.purpose;
    }
    return `Subject: ${fields.subject}
Date: ${fields.date}
Time: ${fields.time}
Venue: ${fields.venue}
Purpose: ${fields.purpose}
Agenda: ${fields.agenda.replace(/\n/g, "\\n")}
Participants: ${fields.participants}
Instructions: ${fields.instructions}
Closing: ${fields.closing}
Signature: ${fields.signature}`;
  };

  const handleSave = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const generatedBody = generateAnnouncementText(form);
      const payload = {
        title: form.title,
        body: generatedBody,
        category: form.category,
        visibility: form.visibility,
        status: form.status,
        pinned: form.pinned,
        event_date: form.event_date || null
      };
      if (editing) {
        await api.put(`/announcements/${editing.id}`, payload);
      } else {
        await api.post("/announcements", payload);
      }
      setShowEditor(false);
      fetchAnnouncements();
    } catch { /* ignore */ }
    setSaving(false);
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/announcements/${id}`);
      setDeleteId(null);
      fetchAnnouncements();
    } catch { /* ignore */ }
  };

  const handleArchive = async (ann: Announcement) => {
    await api.put(`/announcements/${ann.id}`, { status: "Archived" });
    fetchAnnouncements();
  };

  const handleTogglePin = async (ann: Announcement) => {
    await api.put(`/announcements/${ann.id}`, { pinned: !ann.pinned });
    fetchAnnouncements();
  };

  const visIcon = (v: string) => {
    if (v === "Public") return <Globe size={12} className="text-green-500" />;
    if (v === "Internal") return <Lock size={12} className="text-amber-500" />;
    return <Building2 size={12} className="text-blue-500" />;
  };

  const handleCategoryChange = (cat: string) => {
    setForm(prev => ({
      ...prev,
      category: cat,
      title: prev.title || `${cat} Notice`,
      subject: prev.subject || `${cat} Notification`,
      closing: cat === "Meeting" ? "Your prompt attendance is highly appreciated." : "Please be guided accordingly.",
    }));
  };

  // Human friendly display helper for structured announcements
  const renderAnnouncementBody = (ann: Announcement) => {
    if (ann.category === "General Announcement") {
      return <p className="whitespace-pre-line text-slate-600 dark:text-slate-300">{ann.body}</p>;
    }
    const parsed = parseBodyText(ann.body, ann.category);
    return (
      <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800 text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
        <p><strong>Subject:</strong> {parsed.subject}</p>
        <p><strong>Date:</strong> {parsed.date}</p>
        <p><strong>Time:</strong> {parsed.time}</p>
        <p><strong>Venue:</strong> {parsed.venue}</p>
        <p><strong>Purpose:</strong> {parsed.purpose}</p>
        {parsed.agenda && (
          <div className="mt-1">
            <strong>Agenda:</strong>
            <pre className="mt-1 whitespace-pre-wrap font-sans bg-slate-100 dark:bg-slate-800 p-2 rounded">{parsed.agenda}</pre>
          </div>
        )}
        <p><strong>Participants:</strong> {parsed.participants}</p>
        {parsed.instructions && <p><strong>Instructions:</strong> {parsed.instructions}</p>}
        <p className="italic pt-2">{parsed.closing}</p>
        <p className="font-semibold text-right pt-2">— {parsed.signature}</p>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
            <Megaphone className="text-blue-600" size={26} /> Announcements
          </h2>
          <p className="text-sm text-slate-400 mt-1">Manage and publish organizational announcements.</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg hover:-translate-y-0.5 transition-all"
        >
          <Plus size={16} /> New Announcement
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search announcements..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm focus:outline-none focus:border-blue-500 transition-colors text-slate-700 dark:text-slate-200"
          />
        </div>
        <div className="flex gap-3">
          <div className="relative">
            <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value)}
              className="pl-8 pr-8 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200 appearance-none"
            >
              <option>All</option>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
          <div className="relative">
            <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="pl-8 pr-8 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200 appearance-none"
            >
              <option>All</option>
              {STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {announcements.map(ann => (
            <div
              key={ann.id}
              className={`bg-white dark:bg-slate-800 rounded-2xl p-5 border transition-all hover:shadow-md ${
                ann.pinned ? "border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-900/10" : "border-slate-100 dark:border-slate-700"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    {ann.pinned && <Pin size={14} className="text-blue-500" />}
                    <h3 className="text-base font-bold text-slate-800 dark:text-white truncate">{ann.title}</h3>
                  </div>
                  
                  {/* Styled Structured Body */}
                  <div className="mb-3">
                    {renderAnnouncementBody(ann)}
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                      ann.status === "Published" ? "bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400" :
                      ann.status === "Draft" ? "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400" :
                      "bg-amber-50 text-amber-600 dark:bg-amber-900/30"
                    }`}>{ann.status}</span>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 font-medium">{ann.category}</span>
                    <span className="flex items-center gap-1 text-xs text-slate-400">{visIcon(ann.visibility)} {ann.visibility}</span>
                    {ann.event_date && (
                      <span className="flex items-center gap-1 text-xs text-slate-400"><Calendar size={12} /> {new Date(ann.event_date).toLocaleDateString()}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button onClick={() => handleTogglePin(ann)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" title="Toggle pin">
                    <Pin size={15} className={ann.pinned ? "text-blue-500" : "text-slate-400"} />
                  </button>
                  <button onClick={() => openEdit(ann)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" title="Edit">
                    <Edit3 size={15} className="text-slate-400" />
                  </button>
                  <button onClick={() => handleArchive(ann)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" title="Archive">
                    <Archive size={15} className="text-slate-400" />
                  </button>
                  <button onClick={() => setDeleteId(ann.id)} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Delete">
                    <Trash2 size={15} className="text-red-400" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Editor Modal */}
      {showEditor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={e => { if (e.target === e.currentTarget) setShowEditor(false); }}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-8">
            <button onClick={() => setShowEditor(false)} className="absolute top-5 right-5 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700">
              <X size={18} className="text-slate-400" />
            </button>

            <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-6">
              {editing ? "Edit Announcement" : "Create Announcement"}
            </h2>

            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">Category / Type</label>
                  <div className="relative">
                    <select
                      value={form.category}
                      onChange={e => handleCategoryChange(e.target.value)}
                      className="w-full pl-4 pr-8 py-3 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200 appearance-none focus:outline-none focus:border-blue-500"
                    >
                      {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">Announcement Title *</label>
                  <input
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200"
                    placeholder="e.g. Mandatory Faculty Meeting notice"
                  />
                </div>
              </div>

              {/* Structured Template Builder */}
              {form.category !== "General Announcement" ? (
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/30 border border-slate-100 dark:border-slate-800 space-y-4">
                  <p className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Announcement Template Fields</p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Subject</label>
                      <input
                        value={form.subject}
                        onChange={e => setForm({ ...form, subject: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200"
                        placeholder="Meeting Subject"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Venue</label>
                      <input
                        value={form.venue}
                        onChange={e => setForm({ ...form, venue: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200"
                        placeholder="Venue / Location"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Date (Text description)</label>
                      <input
                        value={form.date}
                        onChange={e => setForm({ ...form, date: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200"
                        placeholder="e.g. August 14, 2026"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Time</label>
                      <input
                        value={form.time}
                        onChange={e => setForm({ ...form, time: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200"
                        placeholder="e.g. 10:00 AM - 12:00 PM"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-500 mb-1 block">Purpose</label>
                    <textarea
                      value={form.purpose}
                      onChange={e => setForm({ ...form, purpose: e.target.value })}
                      rows={2}
                      className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200 resize-none"
                      placeholder="Purpose description..."
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Agenda (One per line)</label>
                      <textarea
                        value={form.agenda}
                        onChange={e => setForm({ ...form, agenda: e.target.value })}
                        rows={3}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200 font-mono"
                        placeholder="- Item 1&#10;- Item 2"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Participants</label>
                      <input
                        value={form.participants}
                        onChange={e => setForm({ ...form, participants: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200"
                        placeholder="e.g. All Teachers, Admin Staff"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Additional Instructions</label>
                      <input
                        value={form.instructions}
                        onChange={e => setForm({ ...form, instructions: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200"
                        placeholder="e.g. Prepare report files beforehand"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Closing statement</label>
                      <input
                        value={form.closing}
                        onChange={e => setForm({ ...form, closing: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200"
                        placeholder="Closing statement text"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-500 mb-1 block">Signature / Authority</label>
                    <input
                      value={form.signature}
                      onChange={e => setForm({ ...form, signature: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200"
                      placeholder="e.g. Principal Office"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">Notice Body / Content *</label>
                  <textarea
                    value={form.purpose}
                    onChange={e => setForm({ ...form, purpose: e.target.value })}
                    rows={8}
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200"
                    placeholder="Write your announcement content here..."
                  />
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">Visibility</label>
                  <select value={form.visibility} onChange={e => setForm({ ...form, visibility: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200">
                    {VISIBILITIES.map(v => <option key={v}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">Status</label>
                  <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200">
                    {STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">Event Date (optional)</label>
                  <input
                    type="datetime-local"
                    value={form.event_date}
                    onChange={e => setForm({ ...form, event_date: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="flex items-center pb-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.pinned} onChange={e => setForm({ ...form, pinned: e.target.checked })} className="w-4 h-4 rounded border-slate-300" />
                  <span className="text-sm text-slate-600 dark:text-slate-300 font-medium">Pin this announcement</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button onClick={() => setShowEditor(false)} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving || !form.title.trim()}
                  className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  {editing ? "Update" : "Create"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setDeleteId(null)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-sm w-full shadow-2xl border border-slate-200 dark:border-slate-700 text-center" onClick={e => e.stopPropagation()}>
            <Trash2 size={40} className="mx-auto text-red-400 mb-4" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">Delete Announcement?</h3>
            <p className="text-sm text-slate-400 mb-6">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700">Cancel</button>
              <button onClick={() => handleDelete(deleteId)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
