"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase, Contact } from "@/lib/supabase";

const STAGES = ["lead", "talking", "negotiating", "closed", "dead"] as const;

const STAGE_COLORS: Record<string, string> = {
  lead: "bg-gray-600 text-gray-100",
  talking: "bg-blue-600 text-blue-100",
  negotiating: "bg-yellow-600 text-yellow-100",
  closed: "bg-green-600 text-green-100",
  dead: "bg-red-600 text-red-100",
};

const STAGE_DOT: Record<string, string> = {
  lead: "bg-gray-400",
  talking: "bg-blue-400",
  negotiating: "bg-yellow-400",
  closed: "bg-green-400",
  dead: "bg-red-400",
};

type SortKey = "name" | "deal_stage" | "follow_up_date" | "created_at";

function StageBadge({ stage }: { stage: string }) {
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${STAGE_COLORS[stage] || "bg-gray-600"}`}>
      {stage}
    </span>
  );
}

function Modal({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-6" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

export default function Home() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<SortKey>("created_at");
  const [view, setView] = useState<"list" | "pipeline">("list");

  // Add contact modal
  const [showAdd, setShowAdd] = useState(false);
  const [newContact, setNewContact] = useState({ name: "", company: "", email: "", notes: "", deal_stage: "lead", follow_up_date: "" });

  // Edit modal
  const [editing, setEditing] = useState<Contact | null>(null);
  const [editForm, setEditForm] = useState({ deal_stage: "", notes: "", follow_up_date: "" });

  const fetchContacts = useCallback(async () => {
    const { data, error } = await supabase
      .from("contacts")
      .select("*")
      .order(sortBy, { ascending: sortBy === "name" });
    if (!error && data) setContacts(data as Contact[]);
    setLoading(false);
  }, [sortBy]);

  useEffect(() => { fetchContacts(); }, [fetchContacts]);

  const addContact = async () => {
    if (!newContact.name.trim()) return;
    const payload: Record<string, string> = { name: newContact.name, deal_stage: newContact.deal_stage };
    if (newContact.company) payload.company = newContact.company;
    if (newContact.email) payload.email = newContact.email;
    if (newContact.notes) payload.notes = newContact.notes;
    if (newContact.follow_up_date) payload.follow_up_date = newContact.follow_up_date;

    const { error } = await supabase.from("contacts").insert(payload);
    if (!error) {
      setNewContact({ name: "", company: "", email: "", notes: "", deal_stage: "lead", follow_up_date: "" });
      setShowAdd(false);
      fetchContacts();
    }
  };

  const startEdit = (c: Contact) => {
    setEditing(c);
    setEditForm({ deal_stage: c.deal_stage, notes: c.notes || "", follow_up_date: c.follow_up_date || "" });
  };

  const saveEdit = async () => {
    if (!editing) return;
    const { error } = await supabase
      .from("contacts")
      .update({ deal_stage: editForm.deal_stage, notes: editForm.notes || null, follow_up_date: editForm.follow_up_date || null, updated_at: new Date().toISOString() })
      .eq("id", editing.id);
    if (!error) { setEditing(null); fetchContacts(); }
  };

  const deleteContact = async (id: string) => {
    await supabase.from("contacts").delete().eq("id", id);
    fetchContacts();
  };

  const today = new Date().toISOString().split("T")[0];
  const overdueCount = contacts.filter((c) => c.follow_up_date && c.follow_up_date <= today && c.deal_stage !== "closed" && c.deal_stage !== "dead").length;

  const pipelineGroups = STAGES.map((stage) => ({
    stage,
    contacts: contacts.filter((c) => c.deal_stage === stage),
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-pulse text-gray-400 text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">My CRM</h1>
          <p className="text-gray-400 mt-1">
            {contacts.length} contact{contacts.length !== 1 && "s"}
            {overdueCount > 0 && (
              <span className="text-yellow-400 ml-2">· {overdueCount} overdue follow-up{overdueCount !== 1 && "s"}</span>
            )}
          </p>
        </div>
        <div className="flex gap-3">
          <div className="flex bg-gray-800 rounded-lg p-1">
            <button onClick={() => setView("list")} className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${view === "list" ? "bg-gray-700 text-white" : "text-gray-400 hover:text-white"}`}>
              List
            </button>
            <button onClick={() => setView("pipeline")} className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${view === "pipeline" ? "bg-gray-700 text-white" : "text-gray-400 hover:text-white"}`}>
              Pipeline
            </button>
          </div>
          <button onClick={() => setShowAdd(true)} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
            + Add Contact
          </button>
        </div>
      </div>

      {/* List View */}
      {view === "list" && (
        <>
          <div className="flex gap-2 mb-4">
            {(["name", "deal_stage", "follow_up_date", "created_at"] as SortKey[]).map((key) => (
              <button key={key} onClick={() => setSortBy(key)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${sortBy === key ? "bg-gray-700 text-white" : "bg-gray-800 text-gray-400 hover:text-white"}`}>
                {key === "deal_stage" ? "Stage" : key === "follow_up_date" ? "Follow-up" : key === "created_at" ? "Newest" : "Name"}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {contacts.map((c) => {
              const overdue = c.follow_up_date && c.follow_up_date <= today && c.deal_stage !== "closed" && c.deal_stage !== "dead";
              return (
                <div key={c.id} onClick={() => startEdit(c)} className={`bg-gray-900 border rounded-xl p-4 cursor-pointer hover:border-gray-600 transition ${overdue ? "border-yellow-600/50" : "border-gray-800"}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-2.5 h-2.5 rounded-full ${STAGE_DOT[c.deal_stage]}`} />
                      <div>
                        <span className="font-semibold text-white">{c.name}</span>
                        {c.company && <span className="text-gray-400 ml-2">· {c.company}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {c.follow_up_date && (
                        <span className={`text-xs ${overdue ? "text-yellow-400 font-medium" : "text-gray-500"}`}>
                          {overdue && "⚠ "}{c.follow_up_date}
                        </span>
                      )}
                      <StageBadge stage={c.deal_stage} />
                    </div>
                  </div>
                  {c.notes && <p className="text-gray-400 text-sm mt-2 line-clamp-2">{c.notes}</p>}
                  {c.email && <p className="text-gray-500 text-xs mt-1">{c.email}</p>}
                </div>
              );
            })}
            {contacts.length === 0 && (
              <div className="text-center py-16 text-gray-500">
                No contacts yet. Add your first one.
              </div>
            )}
          </div>
        </>
      )}

      {/* Pipeline View */}
      {view === "pipeline" && (
        <div className="grid grid-cols-5 gap-3">
          {pipelineGroups.map(({ stage, contacts: stageContacts }) => (
            <div key={stage} className="bg-gray-900/50 rounded-xl p-3 border border-gray-800">
              <div className="flex items-center gap-2 mb-3">
                <div className={`w-2.5 h-2.5 rounded-full ${STAGE_DOT[stage]}`} />
                <h3 className="text-sm font-semibold capitalize text-gray-300">{stage}</h3>
                <span className="text-xs text-gray-500 ml-auto">{stageContacts.length}</span>
              </div>
              <div className="space-y-2">
                {stageContacts.map((c) => (
                  <div key={c.id} onClick={() => startEdit(c)} className="bg-gray-800 rounded-lg p-3 cursor-pointer hover:bg-gray-750 transition border border-gray-700/50">
                    <p className="font-medium text-white text-sm">{c.name}</p>
                    {c.company && <p className="text-gray-400 text-xs mt-0.5">{c.company}</p>}
                    {c.follow_up_date && (
                      <p className={`text-xs mt-1.5 ${c.follow_up_date <= today ? "text-yellow-400" : "text-gray-500"}`}>
                        📅 {c.follow_up_date}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Contact Modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)}>
        <h2 className="text-xl font-bold text-white mb-4">Add Contact</h2>
        <div className="space-y-3">
          <input placeholder="Name *" value={newContact.name} onChange={(e) => setNewContact({ ...newContact, name: e.target.value })} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500" />
          <input placeholder="Company" value={newContact.company} onChange={(e) => setNewContact({ ...newContact, company: e.target.value })} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500" />
          <input placeholder="Email" type="email" value={newContact.email} onChange={(e) => setNewContact({ ...newContact, email: e.target.value })} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500" />
          <select value={newContact.deal_stage} onChange={(e) => setNewContact({ ...newContact, deal_stage: e.target.value })} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-blue-500">
            {STAGES.map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
          </select>
          <input type="date" value={newContact.follow_up_date} onChange={(e) => setNewContact({ ...newContact, follow_up_date: e.target.value })} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-blue-500" />
          <textarea placeholder="Notes" value={newContact.notes} onChange={(e) => setNewContact({ ...newContact, notes: e.target.value })} rows={3} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none" />
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={() => setShowAdd(false)} className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 py-2.5 rounded-lg text-sm font-medium transition">Cancel</button>
          <button onClick={addContact} className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-lg text-sm font-medium transition">Add Contact</button>
        </div>
      </Modal>

      {/* Edit Contact Modal */}
      <Modal open={!!editing} onClose={() => setEditing(null)}>
        {editing && (
          <>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">{editing.name}</h2>
              <button onClick={() => { if (confirm("Delete this contact?")) { deleteContact(editing.id); setEditing(null); } }} className="text-red-400 hover:text-red-300 text-sm">Delete</button>
            </div>
            {editing.company && <p className="text-gray-400 -mt-2 mb-4">{editing.company}</p>}
            {editing.email && <p className="text-gray-500 text-sm -mt-2 mb-4">{editing.email}</p>}
            <div className="space-y-3">
              <div>
                <label className="text-gray-400 text-xs font-medium mb-1 block">Deal Stage</label>
                <div className="flex gap-2 flex-wrap">
                  {STAGES.map((s) => (
                    <button key={s} onClick={() => setEditForm({ ...editForm, deal_stage: s })} className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition ${editForm.deal_stage === s ? STAGE_COLORS[s] : "bg-gray-800 text-gray-400 hover:text-white"}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-gray-400 text-xs font-medium mb-1 block">Follow-up Date</label>
                <input type="date" value={editForm.follow_up_date} onChange={(e) => setEditForm({ ...editForm, follow_up_date: e.target.value })} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="text-gray-400 text-xs font-medium mb-1 block">Notes</label>
                <textarea value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} rows={4} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none" />
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setEditing(null)} className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 py-2.5 rounded-lg text-sm font-medium transition">Cancel</button>
              <button onClick={saveEdit} className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-lg text-sm font-medium transition">Save Changes</button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
