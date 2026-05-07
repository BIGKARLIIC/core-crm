import { create } from "zustand";
import type {
  Activity,
  ActivityType,
  Company,
  Contact,
  CrmData,
  Deal,
  DealStage,
  Lead,
  Note,
  RelatedType,
  Task,
  User,
} from "./types";
import { buildSeed } from "./seed";
import { supabase } from "@/integrations/supabase/client";
import {
  loadCrmDataFromSupabase,
  saveCrmDataToSupabase,
  type SnapshotClient,
} from "./supabase-sync";

const STORAGE_KEY = "crm-data-v1";
const SESSION_KEY = "crm-session-v1";
const REMOTE_SAVE_DELAY_MS = 300;

type SyncStatus = "idle" | "loading" | "ready" | "error";

let remoteSaveTimer: ReturnType<typeof setTimeout> | undefined;

function cloneData(data: CrmData): CrmData {
  return JSON.parse(JSON.stringify(data)) as CrmData;
}

function getSupabaseSnapshotClient(): SnapshotClient {
  return supabase as unknown as SnapshotClient;
}

function scheduleRemotePersist(data: CrmData) {
  if (typeof window === "undefined") return;

  const snapshot = cloneData(data);
  if (remoteSaveTimer) clearTimeout(remoteSaveTimer);

  remoteSaveTimer = setTimeout(() => {
    void saveCrmDataToSupabase(getSupabaseSnapshotClient(), snapshot)
      .then(() => {
        useCrm.setState({ syncStatus: "ready", syncError: null });
      })
      .catch((error: unknown) => {
        const message =
          error instanceof Error ? error.message : "Failed to save CRM data to Supabase";
        console.error("[CRM sync]", message);
        useCrm.setState({ syncStatus: "error", syncError: message });
      });
  }, REMOTE_SAVE_DELAY_MS);
}

function loadData(): CrmData {
  if (typeof window === "undefined") return buildSeed();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = buildSeed();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as CrmData;
  } catch {
    return buildSeed();
  }
}

function persist(data: CrmData) {
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    scheduleRemotePersist(data);
  }
}

const PREFIX: Record<string, string> = {
  lead: "LD",
  contact: "CT",
  company: "CO",
  deal: "DL",
  task: "TK",
  note: "NT",
  activity: "AC",
};

function nextRef(data: CrmData, kind: keyof typeof PREFIX): string {
  data.counters[kind] = (data.counters[kind] ?? 0) + 1;
  return `${PREFIX[kind]}-${String(data.counters[kind]).padStart(4, "0")}`;
}

const uid = () => Math.random().toString(36).slice(2, 10);
const nowIso = () => new Date().toISOString();

interface CrmState {
  data: CrmData;
  currentUserId: string;
  syncStatus: SyncStatus;
  syncError: string | null;
  syncFromSupabase: () => Promise<void>;
  bump: () => void;
  // mutators
  addLead: (input: Omit<Lead, "id" | "ref" | "createdAt" | "updatedAt">) => Lead;
  updateLead: (id: string, patch: Partial<Lead>) => void;
  deleteLead: (id: string) => void;
  convertLead: (
    leadId: string,
    opts: { createDeal: boolean; dealName?: string; dealValue?: number; dealStage?: DealStage },
  ) => { contact: Contact; company: Company | null; deal: Deal | null };

  addContact: (input: Omit<Contact, "id" | "ref" | "createdAt" | "updatedAt">) => Contact;
  updateContact: (id: string, patch: Partial<Contact>) => void;
  deleteContact: (id: string) => void;

  addCompany: (input: Omit<Company, "id" | "ref" | "createdAt" | "updatedAt">) => Company;
  updateCompany: (id: string, patch: Partial<Company>) => void;
  deleteCompany: (id: string) => void;

  addDeal: (input: Omit<Deal, "id" | "ref" | "createdAt" | "updatedAt">) => Deal;
  updateDeal: (id: string, patch: Partial<Deal>) => void;
  moveDeal: (id: string, stage: DealStage) => void;
  deleteDeal: (id: string) => void;

  addTask: (input: Omit<Task, "id" | "ref" | "createdAt" | "updatedAt">) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  completeTask: (id: string) => void;
  deleteTask: (id: string) => void;

  addNote: (
    input: Omit<Note, "id" | "ref" | "createdAt" | "updatedAt" | "createdByUserId">,
  ) => Note;
  deleteNote: (id: string) => void;

  logActivity: (
    type: ActivityType,
    message: string,
    relatedType: RelatedType,
    relatedId: string,
  ) => Activity;
}

function getSession(): string {
  if (typeof window === "undefined") return "u1";
  return localStorage.getItem(SESSION_KEY) || "u1";
}

export const useCrm = create<CrmState>((set, get) => {
  const initial = loadData();
  const apply = (mutator: (d: CrmData) => void) => {
    const data = get().data;
    mutator(data);
    persist(data);
    set({ data: { ...data } });
  };

  return {
    data: initial,
    currentUserId: getSession(),
    syncStatus: typeof window === "undefined" ? "idle" : "loading",
    syncError: null,
    syncFromSupabase: async () => {
      if (typeof window === "undefined") return;

      set({ syncStatus: "loading", syncError: null });

      try {
        const data = await loadCrmDataFromSupabase(getSupabaseSnapshotClient(), get().data);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        set({ data, syncStatus: "ready", syncError: null });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to load CRM data from Supabase";
        console.error("[CRM sync]", message);
        set({ syncStatus: "error", syncError: message });
      }
    },
    bump: () => set({ data: { ...get().data } }),

    logActivity: (type, message, relatedType, relatedId) => {
      const data = get().data;
      const activity: Activity = {
        id: uid(),
        ref: nextRef(data, "activity"),
        type,
        message,
        relatedType,
        relatedId,
        createdByUserId: get().currentUserId,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      data.activities.unshift(activity);
      persist(data);
      set({ data: { ...data } });
      return activity;
    },

    addLead: (input) => {
      const data = get().data;
      const lead: Lead = {
        ...input,
        id: uid(),
        ref: nextRef(data, "lead"),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      data.leads.unshift(lead);
      persist(data);
      set({ data: { ...data } });
      get().logActivity("lead_created", `Lead created: ${lead.name}`, "lead", lead.id);
      return lead;
    },
    updateLead: (id, patch) =>
      apply((d) => {
        const i = d.leads.findIndex((l) => l.id === id);
        if (i >= 0) d.leads[i] = { ...d.leads[i], ...patch, updatedAt: nowIso() };
      }),
    deleteLead: (id) =>
      apply((d) => {
        d.leads = d.leads.filter((l) => l.id !== id);
        d.notes = d.notes.filter((n) => !(n.relatedType === "lead" && n.relatedId === id));
        d.activities = d.activities.filter(
          (a) => !(a.relatedType === "lead" && a.relatedId === id),
        );
        d.tasks = d.tasks.map((t) =>
          t.relatedType === "lead" && t.relatedId === id
            ? { ...t, relatedType: null, relatedId: null, updatedAt: nowIso() }
            : t,
        );
      }),

    convertLead: (leadId, opts) => {
      const data = get().data;
      const lead = data.leads.find((l) => l.id === leadId);
      if (!lead) throw new Error("Lead not found");

      // Dedupe company by name
      let company: Company | null = null;
      if (lead.companyName?.trim()) {
        const norm = lead.companyName.trim().toLowerCase();
        company = data.companies.find((c) => c.name.trim().toLowerCase() === norm) ?? null;
        if (!company) {
          company = {
            id: uid(),
            ref: nextRef(data, "company"),
            name: lead.companyName.trim(),
            contactPersonId: null,
            createdAt: nowIso(),
            updatedAt: nowIso(),
          };
          data.companies.unshift(company);
        }
      }

      // Dedupe contact by email
      const emailNorm = lead.email.trim().toLowerCase();
      let contact = data.contacts.find((c) => c.email.trim().toLowerCase() === emailNorm) ?? null;
      if (!contact) {
        contact = {
          id: uid(),
          ref: nextRef(data, "contact"),
          name: lead.name,
          email: lead.email,
          phone: lead.phone,
          companyId: company?.id ?? null,
          createdAt: nowIso(),
          updatedAt: nowIso(),
        };
        data.contacts.unshift(contact);
      } else if (company && !contact.companyId) {
        contact.companyId = company.id;
        contact.updatedAt = nowIso();
      }
      if (company && !company.contactPersonId) company.contactPersonId = contact.id;

      let deal: Deal | null = null;
      if (opts.createDeal) {
        deal = {
          id: uid(),
          ref: nextRef(data, "deal"),
          name: opts.dealName?.trim() || `${lead.companyName ?? lead.name} Deal`,
          companyId: company?.id ?? null,
          contactId: contact.id,
          value: opts.dealValue ?? 0,
          stage: opts.dealStage ?? "New",
          assignedUserId: lead.assignedUserId,
          createdAt: nowIso(),
          updatedAt: nowIso(),
        };
        data.deals.unshift(deal);
      }

      const li = data.leads.findIndex((l) => l.id === leadId);
      if (li >= 0) data.leads[li] = { ...data.leads[li], status: "Converted", updatedAt: nowIso() };

      persist(data);
      set({ data: { ...data } });

      get().logActivity("lead_converted", `Lead converted: ${lead.name}`, "lead", leadId);
      if (
        company &&
        !data.activities.some((a) => a.type === "company_created" && a.relatedId === company!.id)
      ) {
        get().logActivity(
          "company_created",
          `Company created: ${company.name}`,
          "company",
          company.id,
        );
      }
      get().logActivity(
        "contact_created",
        `Contact created: ${contact.name}`,
        "contact",
        contact.id,
      );
      if (deal) get().logActivity("deal_created", `Deal created: ${deal.name}`, "deal", deal.id);

      return { contact, company, deal };
    },

    addContact: (input) => {
      const data = get().data;
      const c: Contact = {
        ...input,
        id: uid(),
        ref: nextRef(data, "contact"),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      data.contacts.unshift(c);
      persist(data);
      set({ data: { ...data } });
      get().logActivity("contact_created", `Contact created: ${c.name}`, "contact", c.id);
      return c;
    },
    updateContact: (id, patch) =>
      apply((d) => {
        const i = d.contacts.findIndex((c) => c.id === id);
        if (i >= 0) d.contacts[i] = { ...d.contacts[i], ...patch, updatedAt: nowIso() };
      }),
    deleteContact: (id) =>
      apply((d) => {
        d.contacts = d.contacts.filter((c) => c.id !== id);
        d.deals = d.deals.map((dl) =>
          dl.contactId === id ? { ...dl, contactId: null, updatedAt: nowIso() } : dl,
        );
        d.companies = d.companies.map((co) =>
          co.contactPersonId === id ? { ...co, contactPersonId: null, updatedAt: nowIso() } : co,
        );
        d.notes = d.notes.filter((n) => !(n.relatedType === "contact" && n.relatedId === id));
        d.activities = d.activities.filter(
          (a) => !(a.relatedType === "contact" && a.relatedId === id),
        );
        d.tasks = d.tasks.map((t) =>
          t.relatedType === "contact" && t.relatedId === id
            ? { ...t, relatedType: null, relatedId: null, updatedAt: nowIso() }
            : t,
        );
      }),

    addCompany: (input) => {
      const data = get().data;
      const c: Company = {
        ...input,
        id: uid(),
        ref: nextRef(data, "company"),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      data.companies.unshift(c);
      persist(data);
      set({ data: { ...data } });
      get().logActivity("company_created", `Company created: ${c.name}`, "company", c.id);
      return c;
    },
    updateCompany: (id, patch) =>
      apply((d) => {
        const i = d.companies.findIndex((c) => c.id === id);
        if (i >= 0) d.companies[i] = { ...d.companies[i], ...patch, updatedAt: nowIso() };
      }),
    deleteCompany: (id) =>
      apply((d) => {
        d.companies = d.companies.filter((c) => c.id !== id);
        d.contacts = d.contacts.map((c) =>
          c.companyId === id ? { ...c, companyId: null, updatedAt: nowIso() } : c,
        );
        d.deals = d.deals.map((dl) =>
          dl.companyId === id ? { ...dl, companyId: null, updatedAt: nowIso() } : dl,
        );
        d.notes = d.notes.filter((n) => !(n.relatedType === "company" && n.relatedId === id));
        d.activities = d.activities.filter(
          (a) => !(a.relatedType === "company" && a.relatedId === id),
        );
        d.tasks = d.tasks.map((t) =>
          t.relatedType === "company" && t.relatedId === id
            ? { ...t, relatedType: null, relatedId: null, updatedAt: nowIso() }
            : t,
        );
      }),

    addDeal: (input) => {
      const data = get().data;
      const d: Deal = {
        ...input,
        id: uid(),
        ref: nextRef(data, "deal"),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      data.deals.unshift(d);
      persist(data);
      set({ data: { ...data } });
      get().logActivity("deal_created", `Deal created: ${d.name}`, "deal", d.id);
      return d;
    },
    updateDeal: (id, patch) =>
      apply((d) => {
        const i = d.deals.findIndex((dl) => dl.id === id);
        if (i >= 0) d.deals[i] = { ...d.deals[i], ...patch, updatedAt: nowIso() };
      }),
    moveDeal: (id, stage) => {
      const data = get().data;
      const deal = data.deals.find((d) => d.id === id);
      if (!deal || deal.stage === stage) return;
      const old = deal.stage;
      deal.stage = stage;
      deal.updatedAt = nowIso();
      persist(data);
      set({ data: { ...data } });
      get().logActivity("deal_stage_changed", `Stage changed: ${old} → ${stage}`, "deal", id);
    },
    deleteDeal: (id) =>
      apply((d) => {
        d.deals = d.deals.filter((dl) => dl.id !== id);
        d.notes = d.notes.filter((n) => !(n.relatedType === "deal" && n.relatedId === id));
        d.activities = d.activities.filter(
          (a) => !(a.relatedType === "deal" && a.relatedId === id),
        );
        d.tasks = d.tasks.map((t) =>
          t.relatedType === "deal" && t.relatedId === id
            ? { ...t, relatedType: null, relatedId: null, updatedAt: nowIso() }
            : t,
        );
      }),

    addTask: (input) => {
      const data = get().data;
      const t: Task = {
        ...input,
        id: uid(),
        ref: nextRef(data, "task"),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      data.tasks.unshift(t);
      persist(data);
      set({ data: { ...data } });
      if (t.relatedType && t.relatedId) {
        get().logActivity("task_created", `Task created: ${t.title}`, t.relatedType, t.relatedId);
      }
      return t;
    },
    updateTask: (id, patch) =>
      apply((d) => {
        const i = d.tasks.findIndex((t) => t.id === id);
        if (i >= 0) d.tasks[i] = { ...d.tasks[i], ...patch, updatedAt: nowIso() };
      }),
    completeTask: (id) => {
      const data = get().data;
      const t = data.tasks.find((tk) => tk.id === id);
      if (!t) return;
      t.status = "Completed";
      t.updatedAt = nowIso();
      persist(data);
      set({ data: { ...data } });
      if (t.relatedType && t.relatedId) {
        get().logActivity(
          "task_completed",
          `Task completed: ${t.title}`,
          t.relatedType,
          t.relatedId,
        );
      }
    },
    deleteTask: (id) =>
      apply((d) => {
        d.tasks = d.tasks.filter((t) => t.id !== id);
      }),

    addNote: (input) => {
      const data = get().data;
      const note: Note = {
        ...input,
        id: uid(),
        ref: nextRef(data, "note"),
        createdByUserId: get().currentUserId,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      data.notes.unshift(note);
      persist(data);
      set({ data: { ...data } });
      get().logActivity("note_added", "Note added", note.relatedType, note.relatedId);
      return note;
    },
    deleteNote: (id) =>
      apply((d) => {
        d.notes = d.notes.filter((n) => n.id !== id);
      }),
  };
});

// Auth helpers (mock)
export function getCurrentUser(): User | null {
  if (typeof window === "undefined") return null;
  const id = localStorage.getItem(SESSION_KEY);
  if (!id) return null;
  return useCrm.getState().data.users.find((u) => u.id === id) ?? null;
}

export function loginMock(email: string): User {
  const data = useCrm.getState().data;
  const user =
    data.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? data.users[0];
  if (typeof window !== "undefined") localStorage.setItem(SESSION_KEY, user.id);
  useCrm.setState({ currentUserId: user.id });
  return user;
}

export function logoutMock() {
  if (typeof window !== "undefined") localStorage.removeItem(SESSION_KEY);
  useCrm.setState({ currentUserId: "" });
}

// Selectors / derived
export function getLastActivityAt(data: CrmData, type: RelatedType, id: string): string | null {
  const acts = data.activities.filter((a) => a.relatedType === type && a.relatedId === id);
  const notes = data.notes.filter((n) => n.relatedType === type && n.relatedId === id);
  const all = [...acts.map((a) => a.createdAt), ...notes.map((n) => n.createdAt)];
  if (!all.length) return null;
  return all.sort().at(-1) ?? null;
}

export function getNextTask(data: CrmData, type: RelatedType, id: string): Task | null {
  const upcoming = data.tasks
    .filter(
      (t) => t.relatedType === type && t.relatedId === id && t.status !== "Completed" && t.dueDate,
    )
    .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1));
  return upcoming[0] ?? null;
}

export function getOwnersForCompany(data: CrmData, companyId: string): string[] {
  const ids = new Set<string>();
  data.deals.filter((d) => d.companyId === companyId).forEach((d) => ids.add(d.assignedUserId));
  data.leads
    .filter(
      (l) =>
        l.companyName &&
        data.companies.find((c) => c.id === companyId)?.name.toLowerCase() ===
          l.companyName.toLowerCase(),
    )
    .forEach((l) => ids.add(l.assignedUserId));
  return Array.from(ids);
}

export function getOwnersForContact(data: CrmData, contactId: string): string[] {
  const ids = new Set<string>();
  data.deals.filter((d) => d.contactId === contactId).forEach((d) => ids.add(d.assignedUserId));
  return Array.from(ids);
}

export function describeLinks(data: CrmData, type: RelatedType, id: string) {
  const counts = {
    contacts: 0,
    deals: 0,
    tasks: 0,
    notes: 0,
    activities: 0,
  };
  if (type === "company") {
    counts.contacts = data.contacts.filter((c) => c.companyId === id).length;
    counts.deals = data.deals.filter((d) => d.companyId === id).length;
  }
  if (type === "contact") {
    counts.deals = data.deals.filter((d) => d.contactId === id).length;
  }
  counts.tasks = data.tasks.filter((t) => t.relatedType === type && t.relatedId === id).length;
  counts.notes = data.notes.filter((n) => n.relatedType === type && n.relatedId === id).length;
  counts.activities = data.activities.filter(
    (a) => a.relatedType === type && a.relatedId === id,
  ).length;
  return counts;
}

if (typeof window !== "undefined") {
  void useCrm.getState().syncFromSupabase();
}
