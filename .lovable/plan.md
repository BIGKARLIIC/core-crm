# Internal CRM MVP — Final Plan

Locking in the plan with your final clarifications. Approving this switches to build mode.

## Design language

White / very light gray background, white cards, 1px subtle borders, one muted accent color (slate/indigo), compact spacing, system sans-serif. No gradients, no decorative animations. Desktop-first, sidebar collapses on smaller screens.

## App shell

- **Login** (`/login`) — mock auth; any credentials log in as Admin.
- **Protected layout** (`/_authenticated/*`) — redirects to `/login` if no mock session.
- **Sidebar**: Dashboard, Leads, Contacts, Companies, Deals Pipeline, Tasks, Notes / Activity, Settings.
- **Topbar**: page title, global search, user dropdown (Profile, Logout).
- Mock auth context (`user`, `login`, `logout`, `hasRole`) — Supabase-swappable.

## Data layer (mock, swappable)

Single `store/` module: typed entities + CRUD wrapped by React Query, seeded with realistic sample data, persisted to localStorage. Future Supabase swap is a one-file change.

- **Reference IDs**: every record has UUID `id` + short ref (`LD-0001`, `CT-0001`, `CO-0001`, `DL-0001`, `TK-0001`, `NT-0001`, `AC-0001`).
- **Timestamps (clarification 3)**: every entity has `createdAt` and `updatedAt`; the store automatically bumps `updatedAt` on every write.
- **Ownership**: Leads, Deals, Tasks have `assignedUserId`. Contacts/Companies show derived "Owners" from linked leads/deals.
- **Derived**: `lastActivityAt` (max activity/note/task timestamp), `nextTask` (earliest upcoming non-completed task) — surfaced as columns on Leads, Contacts, Companies, Deals.
- **Currency (clarification 1)**: deal values stored as numbers, formatted as **EUR (€)** via `Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })`. A single `formatCurrency` helper centralizes this so the currency can later be made configurable per workspace.
- Entities, enums, and relationships exactly as specified (Lead, Contact, Company, Deal, Task, Note, Activity).
- Activities auto-logged on: lead created/converted, contact created, company created, deal created, deal stage changed, task created, task completed, note added.

## Safe deletes (clarification 4)

`deleteEntity` checks for linked records before removing. If anything is linked (contacts, deals, tasks, notes, activities), the confirmation dialog shows a warning summarizing what will be affected. For MVP the user can still confirm; on confirm we cascade-detach (set foreign keys to null where appropriate) and cascade-delete owned records (notes/activities/tasks tied directly to the deleted entity), then toast a summary like "Deleted Acme Inc. — 3 contacts unlinked, 2 deals unlinked".

## Pages

### Dashboard
Stat cards: Total Leads, Open Deals, Deals Won, Tasks Due Today, Overdue Tasks. Recent Activity feed, Upcoming Tasks list, pipeline summary (count + total € per stage).

### Leads
Columns: Ref, Name, Email, Phone, Company, Status, Source, Owner, Last Activity, Next Task, Created, Actions. Add/Edit modal, delete confirm, search, filters. Side panel with **Convert Lead** that dedupes Company by lowercased name and Contact by lowercased email; optional Deal step; logs activity.

### Contacts
Columns: Ref, Name, Email, Phone, Company, Position, Owners, Last Activity, Next Task, Created, Actions.

### Companies
Columns: Ref, Name, Website, Industry, Size, Contact Person, Owners, Last Activity, Next Task, Created, Actions.

### Deals Pipeline
Kanban with 6 stages. **Column header shows count + total € for the stage.** Cards show ref, name, company, value (€), contact, expected close, owner avatar, next-task indicator. Drag updates stage and logs activity. Owner/stage filters and search.

### Tasks
Columns: Ref, Title, Related, Due, Priority, Status, Owner, Actions. Tabs: All / Pending / Completed / Overdue (overdue derived).

### Notes / Activity
Tabs: Activity feed (filter by type and related type) + Recent Notes.

### Settings
Placeholder sections: Profile, Team/Users, Pipeline Stages, Lead Sources, Roles & Permissions.

## Detail side panels — unified timeline

All four detail panels (Lead, Contact, Company, Deal) share:
1. Header: ref, name, status/stage, owner.
2. Info grid.
3. Linked records.
4. **Timeline tab**: chronological merged feed of activities + notes + tasks (created/completed) with type icons, actor, relative timestamps. Inline note composer at top.
5. Notes / Tasks tabs.

## Global search (clarification 2)

A `useDetailPanel` global store (Zustand or React context) holds `{ openPanel(type, id) }`. Topbar global search results call `openPanel('lead'|'contact'|'company'|'deal', id)` directly; the panel renders at the app-shell level so it works from any route. If needed, the action also navigates to the matching list page first, then opens the panel.

## Form validation

`react-hook-form` + `zod`:
- Required fields with inline errors and `*`.
- Email: trimmed, valid format, ≤255.
- Deal value: number ≥ 0.
- Expected close date / task due date: valid parseable date.
- String length caps on names and notes.

## Empty states

Reusable `EmptyState` (icon + title + optional CTA) on every list, table, kanban column, and timeline ("No leads yet", "No tasks due", "No deals in this stage", "No activity yet", "No results match your filters").

## Toast feedback (sonner)

Toasts on lead created/updated/deleted/converted, contact/company created/updated/deleted, deal created/updated/moved/deleted, task created/updated/completed/deleted, note added. Errors as `toast.error`.

## Compact, professional UI

Table rows ~36px, 13px text, single subtle border per row, no zebra. Cards 1px border, no shadow except modals/panels. Buttons small/medium only. Single accent color, neutral elsewhere. Status badges are the only color signal.

## Reusable components

`AppSidebar`, `Topbar`, `PageHeader`, `StatCard`, `DataTable`, `SearchInput`, `FilterBar`, `FormModal`, `DetailSidePanel`, `Timeline`, `KanbanBoard`/`Column`/`Card`, `ActivityFeed`, `NotesList`, `TaskList`, `EmptyState`, `StatusBadge`, `RefBadge`, `OwnerAvatar`, `ConfirmDialog`.

## Routes (TanStack Start)

```text
src/routes/
  __root.tsx
  index.tsx              -> redirect to /dashboard or /login
  login.tsx
  _authenticated.tsx     -> guard + sidebar/topbar layout + global panel host
  _authenticated/
    dashboard.tsx
    leads.tsx
    contacts.tsx
    companies.tsx
    deals.tsx
    tasks.tsx
    activity.tsx
    settings.tsx
```

## Build priority (clarification 5)

If anything threatens stability, ship the core flows first and treat the rest as polish:
1. Mock auth + protected shell + sidebar/topbar.
2. Mock data store (with timestamps, refs, activity logging).
3. **Create lead → Convert lead** (with dedupe).
4. **Create / manage deal → move through pipeline** (Kanban with stage totals).
5. **Add tasks** (with overdue logic).
6. **Add notes**.
7. **Unified timeline** in detail panels.
8. **Global search** opening detail panels from any route.
9. Then: filters, settings placeholders, dashboard polish, derived Last Activity / Next Task columns.

## Out of scope

No email integration, automation, advanced analytics, AI, real permissions, payments, support, public pages, charts, or flashy animations.

## Tech

TanStack Start + Router file-based routes; `_authenticated` guards via `beforeLoad`. TanStack Query over the mock store. `@dnd-kit/core` for Kanban. `react-hook-form` + `zod` for forms. `sonner` for toasts. `zustand` for the global detail-panel store. localStorage persistence for mock data + session.
