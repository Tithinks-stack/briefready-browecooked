# BriefReady — Developer / Freelancer Interface (`frontend/developer`)

The **Developer / Freelancer Interface** for BriefReady, built with Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, Lucide React, Framer Motion, React Hook Form, Zod, and Supabase-ready service adapters using the **Midnight Glass** design system.

## Core Freelancer Workflow

`Receive Project Invitation → Review Brief → Submit Proposal → Accept Project → Build Team → Manage Milestones → Submit Preview → Resolve Feedback → Complete Project`

## Implemented Screens

- `/login` — Email/password login, Google sign-in placeholder, registration, forgot password, email verification state, and Client/Freelancer role-mode switching.
- `/onboarding` — Freelancer profile onboarding with completion meter, skills, specializations, experience level, portfolio links, preferred categories, and availability.
- `/dashboard` — Specialist overview with KPI cards (no financial/earnings widgets), invitations, active projects, upcoming milestones, recent activity, and platform-derived reputation overview.
- `/invitations` & `/invitations/[id]` — Project invitation inbox and structured brief inspection (Original Client Request separated from Confirmed/Unclear/Missing items, client clarifications, deliverables, attachments, clarity ratio).
- `/proposals` — AI-assisted proposal builder with strict brief-fidelity verification (preserves Confirmed facts and open questions; detects unverified/invented claims), portfolio links, proposal status tracking, and Accept/Decline project controls when selected.
- `/projects` & `/projects/[id]` — Active project workspaces for accepted leads (overview, confirmed brief, deliverables, team, sequential milestone board, reviews, scope watch, messages, and activity log).
- `/team` — Team Workspace to invite/remove teammates, assign specialties, assign phases/milestones, and inspect all specialist message threads as Project Lead.
- `/milestones` — Milestone board & sequential phase timeline (`Not started`, `In progress`, `In review`, `Approved`) where upcoming phases remain locked until the client approves the current phase.
- `/reviews` — Visual Review & Annotation system with screenshot/file preview submission, optional validated live preview URL sandbox, pin/circle annotation viewer, AI interpretation panel (Accept / Edit / Reject suggestions before any work changes), and Resolve workflow.
- `/scope-watch` — Scope classification (`Within scope`, `Clarification of existing item`, `New / out of scope`), Lead classification override with audit log, change-request Accept (adds new Confirmed brief version) / Dismiss (with reason), and scope-health summary.
- `/messages` — Project-based messaging between client and specialists, with Lead visibility across all specialist threads.
- `/notifications` — In-app notification centre covering all 10 specialist lifecycle events (Supabase Realtime ready).
- `/profile` — Public-facing freelancer profile & reputation view enforcing platform-derived trust badges, completion ratio calculation, and "New" badge for unrated profiles.
- `/settings` — Personal info, profile & portfolio, account security, notification preferences, privacy, availability, and role-mode controls.

## Running Locally

```bash
cd frontend/developer
pnpm install
pnpm dev
```

Open [http://localhost:3001](http://localhost:3001).

## Backend & Supabase Integration Points

Service adapters in `src/services/` are prepared for FastAPI (`NEXT_PUBLIC_API_URL`) and Supabase (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`):
- `src/services/apiConfig.ts` & `src/services/supabaseClient.ts`
- `src/services/developerAuthService.ts`
- `src/services/developerWorkspaceService.ts`
- `src/services/aiAssistantService.ts` (proposal fidelity checker, visual annotation interpretation, scope classification)
