export type UserRole = "admin" | "user";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  initials: string;
}

export type LeadStatus = "New" | "Contacted" | "Qualified" | "Unqualified" | "Converted";
export const LEAD_STATUSES: LeadStatus[] = ["New", "Contacted", "Qualified", "Unqualified", "Converted"];
export const LEAD_SOURCES = ["Website", "Referral", "Cold Outreach", "Event", "LinkedIn", "Other"] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export type DealStage = "New" | "Contacted" | "Proposal Sent" | "Negotiation" | "Won" | "Lost";
export const DEAL_STAGES: DealStage[] = ["New", "Contacted", "Proposal Sent", "Negotiation", "Won", "Lost"];

export type TaskPriority = "Low" | "Medium" | "High";
export const TASK_PRIORITIES: TaskPriority[] = ["Low", "Medium", "High"];
export type TaskStatus = "Pending" | "Completed";
export const TASK_STATUSES: TaskStatus[] = ["Pending", "Completed"];

export type RelatedType = "lead" | "contact" | "company" | "deal";

export interface BaseRecord {
  id: string;
  ref: string;
  createdAt: string;
  updatedAt: string;
}

export interface Lead extends BaseRecord {
  name: string;
  email: string;
  phone?: string;
  companyName?: string;
  status: LeadStatus;
  source: LeadSource;
  assignedUserId: string;
  notes?: string;
}

export interface Contact extends BaseRecord {
  name: string;
  email: string;
  phone?: string;
  companyId?: string | null;
  position?: string;
  notes?: string;
}

export interface Company extends BaseRecord {
  name: string;
  website?: string;
  industry?: string;
  size?: string;
  contactPersonId?: string | null;
  notes?: string;
}

export interface Deal extends BaseRecord {
  name: string;
  companyId?: string | null;
  contactId?: string | null;
  value: number; // EUR
  stage: DealStage;
  expectedCloseDate?: string;
  assignedUserId: string;
  notes?: string;
}

export interface Task extends BaseRecord {
  title: string;
  relatedType?: RelatedType | null;
  relatedId?: string | null;
  dueDate?: string;
  priority: TaskPriority;
  status: TaskStatus;
  assignedUserId: string;
}

export interface Note extends BaseRecord {
  content: string;
  relatedType: RelatedType;
  relatedId: string;
  createdByUserId: string;
}

export type ActivityType =
  | "lead_created"
  | "lead_converted"
  | "contact_created"
  | "company_created"
  | "deal_created"
  | "deal_stage_changed"
  | "task_created"
  | "task_completed"
  | "note_added";

export interface Activity extends BaseRecord {
  type: ActivityType;
  message: string;
  relatedType: RelatedType;
  relatedId: string;
  createdByUserId: string;
}

export interface CrmData {
  users: User[];
  leads: Lead[];
  contacts: Contact[];
  companies: Company[];
  deals: Deal[];
  tasks: Task[];
  notes: Note[];
  activities: Activity[];
  counters: Record<string, number>;
}
