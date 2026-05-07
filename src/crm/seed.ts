import type { CrmData } from "./types";

const now = new Date();
const iso = (daysAgo = 0, hour = 9) => {
  const d = new Date(now);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};
const future = (daysAhead: number) => {
  const d = new Date(now);
  d.setDate(d.getDate() + daysAhead);
  d.setHours(10, 0, 0, 0);
  return d.toISOString();
};

export function buildSeed(): CrmData {
  const users = [
    { id: "u1", name: "Alex Bērziņš", email: "alex@acme.lv", role: "admin" as const, initials: "AB" },
    { id: "u2", name: "Maria Ozola", email: "maria@acme.lv", role: "user" as const, initials: "MO" },
    { id: "u3", name: "Jānis Kalns", email: "janis@acme.lv", role: "user" as const, initials: "JK" },
  ];

  const companies = [
    { id: "co1", ref: "CO-0001", name: "Northwind Trading", website: "northwind.com", industry: "Logistics", size: "50-200", contactPersonId: "ct1", createdAt: iso(40), updatedAt: iso(5) },
    { id: "co2", ref: "CO-0002", name: "Baltic Foods", website: "balticfoods.lv", industry: "Food & Beverage", size: "10-50", contactPersonId: "ct2", createdAt: iso(30), updatedAt: iso(4) },
    { id: "co3", ref: "CO-0003", name: "Riga Robotics", website: "rigarobotics.lv", industry: "Manufacturing", size: "200-500", contactPersonId: "ct3", createdAt: iso(20), updatedAt: iso(2) },
    { id: "co4", ref: "CO-0004", name: "Helio Solar", website: "helio.eu", industry: "Energy", size: "10-50", contactPersonId: null, createdAt: iso(10), updatedAt: iso(1) },
  ];

  const contacts = [
    { id: "ct1", ref: "CT-0001", name: "Eva Liepiņa", email: "eva@northwind.com", phone: "+371 2000 1111", companyId: "co1", position: "Head of Procurement", createdAt: iso(40), updatedAt: iso(5) },
    { id: "ct2", ref: "CT-0002", name: "Toms Krūmiņš", email: "toms@balticfoods.lv", phone: "+371 2000 2222", companyId: "co2", position: "CEO", createdAt: iso(30), updatedAt: iso(4) },
    { id: "ct3", ref: "CT-0003", name: "Anna Sīle", email: "anna@rigarobotics.lv", phone: "+371 2000 3333", companyId: "co3", position: "CTO", createdAt: iso(20), updatedAt: iso(2) },
    { id: "ct4", ref: "CT-0004", name: "Pēteris Zariņš", email: "peteris@helio.eu", phone: "+371 2000 4444", companyId: "co4", position: "Sales Director", createdAt: iso(10), updatedAt: iso(1) },
  ];

  const leads = [
    { id: "ld1", ref: "LD-0001", name: "Linda Vītola", email: "linda@vitnova.lv", phone: "+371 2900 0001", companyName: "Vitnova", status: "New" as const, source: "Website" as const, assignedUserId: "u2", createdAt: iso(3), updatedAt: iso(3) },
    { id: "ld2", ref: "LD-0002", name: "Roberts Ozols", email: "roberts@nordlab.eu", phone: "+371 2900 0002", companyName: "Nordlab", status: "Contacted" as const, source: "LinkedIn" as const, assignedUserId: "u3", createdAt: iso(7), updatedAt: iso(2) },
    { id: "ld3", ref: "LD-0003", name: "Ilze Bērzkalne", email: "ilze@meridian.lv", phone: "+371 2900 0003", companyName: "Meridian", status: "Qualified" as const, source: "Referral" as const, assignedUserId: "u2", createdAt: iso(12), updatedAt: iso(1) },
  ];

  const deals = [
    { id: "dl1", ref: "DL-0001", name: "Northwind Q1 Logistics", companyId: "co1", contactId: "ct1", value: 24000, stage: "Proposal Sent" as const, expectedCloseDate: future(14), assignedUserId: "u2", createdAt: iso(14), updatedAt: iso(2) },
    { id: "dl2", ref: "DL-0002", name: "Baltic Foods POS Rollout", companyId: "co2", contactId: "ct2", value: 12500, stage: "Negotiation" as const, expectedCloseDate: future(7), assignedUserId: "u3", createdAt: iso(20), updatedAt: iso(1) },
    { id: "dl3", ref: "DL-0003", name: "Riga Robotics Dev Program", companyId: "co3", contactId: "ct3", value: 48000, stage: "Contacted" as const, expectedCloseDate: future(30), assignedUserId: "u2", createdAt: iso(8), updatedAt: iso(3) },
    { id: "dl4", ref: "DL-0004", name: "Helio Solar Pilot", companyId: "co4", contactId: "ct4", value: 8200, stage: "New" as const, expectedCloseDate: future(45), assignedUserId: "u3", createdAt: iso(2), updatedAt: iso(2) },
    { id: "dl5", ref: "DL-0005", name: "Northwind Renewal", companyId: "co1", contactId: "ct1", value: 15000, stage: "Won" as const, expectedCloseDate: iso(5), assignedUserId: "u1", createdAt: iso(60), updatedAt: iso(5) },
  ];

  const tasks = [
    { id: "tk1", ref: "TK-0001", title: "Send proposal to Northwind", relatedType: "deal" as const, relatedId: "dl1", dueDate: future(1), priority: "High" as const, status: "Pending" as const, assignedUserId: "u2", createdAt: iso(2), updatedAt: iso(2) },
    { id: "tk2", ref: "TK-0002", title: "Follow up with Roberts", relatedType: "lead" as const, relatedId: "ld2", dueDate: iso(1), priority: "Medium" as const, status: "Pending" as const, assignedUserId: "u3", createdAt: iso(3), updatedAt: iso(3) },
    { id: "tk3", ref: "TK-0003", title: "Demo call with Anna", relatedType: "contact" as const, relatedId: "ct3", dueDate: future(3), priority: "Medium" as const, status: "Pending" as const, assignedUserId: "u2", createdAt: iso(1), updatedAt: iso(1) },
    { id: "tk4", ref: "TK-0004", title: "Contract signed Northwind renewal", relatedType: "deal" as const, relatedId: "dl5", dueDate: iso(5), priority: "Low" as const, status: "Completed" as const, assignedUserId: "u1", createdAt: iso(8), updatedAt: iso(5) },
  ];

  const notes = [
    { id: "nt1", ref: "NT-0001", content: "Eva confirmed budget for Q1.", relatedType: "company" as const, relatedId: "co1", createdByUserId: "u2", createdAt: iso(3), updatedAt: iso(3) },
    { id: "nt2", ref: "NT-0002", content: "Roberts asked for a tailored deck.", relatedType: "lead" as const, relatedId: "ld2", createdByUserId: "u3", createdAt: iso(2), updatedAt: iso(2) },
  ];

  const activities = [
    { id: "ac1", ref: "AC-0001", type: "deal_created" as const, message: "Deal created: Northwind Q1 Logistics", relatedType: "deal" as const, relatedId: "dl1", createdByUserId: "u2", createdAt: iso(14), updatedAt: iso(14) },
    { id: "ac2", ref: "AC-0002", type: "deal_stage_changed" as const, message: "Stage changed: Contacted → Proposal Sent", relatedType: "deal" as const, relatedId: "dl1", createdByUserId: "u2", createdAt: iso(2), updatedAt: iso(2) },
    { id: "ac3", ref: "AC-0003", type: "lead_created" as const, message: "Lead created: Linda Vītola", relatedType: "lead" as const, relatedId: "ld1", createdByUserId: "u2", createdAt: iso(3), updatedAt: iso(3) },
    { id: "ac4", ref: "AC-0004", type: "task_completed" as const, message: "Task completed: Contract signed Northwind renewal", relatedType: "deal" as const, relatedId: "dl5", createdByUserId: "u1", createdAt: iso(5), updatedAt: iso(5) },
    { id: "ac5", ref: "AC-0005", type: "note_added" as const, message: "Note added", relatedType: "company" as const, relatedId: "co1", createdByUserId: "u2", createdAt: iso(3), updatedAt: iso(3) },
  ];

  return {
    users,
    leads,
    contacts,
    companies,
    deals,
    tasks,
    notes,
    activities,
    counters: { lead: 3, contact: 4, company: 4, deal: 5, task: 4, note: 2, activity: 5 },
  };
}
