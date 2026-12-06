# BriefReady: Unified Dual-Persona Platform Audit & Final Migration Plan

BriefReady will be consolidated into **one unified Next.js application** (Approach B) serving both **Client** (`/client/*`) and **Freelancer** (`/freelancer/*`) personas through a single entry point, Supabase Auth & PostgreSQL as the primary shared backend, clearly separated judging demo sessions, and a verified workflow-first migration that preserves all existing components and functionality. No code has been modified yet.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Both final safeguards have been incorporated and verified against the existing Client and Freelancer components. Once you click **Proceed**, execution will begin with **Stage 0** (backup commit + repository state check) followed strictly by **Stage 1** (end-to-end MVP workflow + mandatory checkpoint report) before any Stage 2 work begins.

- **Safeguard 1 — Supabase-First Judging Environment**: Configuring **Supabase Auth and PostgreSQL** is prioritized for the deployed judging environment so **Demo Client** and **Demo Freelancer** share real, persistent project data across separate browser sessions, devices, and incognito windows. A ready-to-run SQL schema + seed script will be provided for Supabase setup. The `localStorage` fallback is strictly a **clearly labelled development/demo-only fallback** when Supabase env vars are absent — never treated or presented as cross-device or cross-session persistence.
- **Safeguard 2 — Component-Verified Schema Compatibility**: All Stage 1 components (Client `VisualReviewView`, `AnnotationCanvas`, `AnnotationComment`, `MilestoneCard`; Developer `MilestoneBoardCard`, Preview Uploader, `AnnotationViewerCanvas`, `AIInterpretationPanel`) have been inspected before finalizing the canonical schema. Every existing field — pin/region geometry, AI interpretation review states, preview versioning & live preview URL sandbox, deliverable checklist items & auto-progress, client feedback / change-request notes, and sequential phase gating — is preserved in full without stripping or simplifying behavior.
- **One Unified App & Backup Protection**: Consolidate into one Next.js application under `/client/*` and `/freelancer/*`, create a backup git commit in Stage 0 before modifying code, keep the original developer directory untouched as a backup, and never delete existing components or mock data until replacements pass checkpoints.
- **Checkpoint Reporting Discipline**: At each checkpoint (Stage 0, Stage 1, Stage 2, Stage 3), report completed work, modified files, exact TypeScript/lint/build/workflow test results, and any remaining issues before advancing.

---

## 1. Repository Audit Findings (10-Point Investigation)

| # | Audit Question | Finding |
| :- | :--- | :--- |
| **1** | **Why do Client and Freelancer exist in separate directories?** | Implementation choice during prototyping, not a technical constraint. Both use identical Next.js 15 App Router, React 19, TypeScript, Tailwind CSS, Radix UI, Framer Motion, Recharts, Zod, React Hook Form, and Midnight Glass theme tokens; only `@supabase/supabase-js` differs. |
| **2** | **Can they currently share authentication?** | **No.** Both run isolated mocked sessions in separate `localStorage` keys across two ports (`3000` vs. `3001`), and the Client app lacks `@supabase/supabase-js`. |
| **3** | **Can they currently share data?** | **No.** Both model the exact same flagship project (*Northstar Treasury Client Portal v2*, Elena Vance as Client, Marcus Lindqvist as Lead Specialist, identical milestones and annotations), stored in disconnected mock files with minor casing/key drift (`"In Progress"` vs. `"In progress"`, `scr-01` vs. `prev-01`). |
| **4** | **Can existing components be consolidated into one app?** | **Yes (~95% direct reuse).** Identical stack and `--br-*` theme tokens enable direct reuse of existing working modules without redesign or unnecessary rewrites. |
| **5** | **Which components and services are duplicated?** | **Duplicated**: ~20 Radix/shadcn UI primitives, Theme Provider/Selector/Studio, utilities, empty/loading/banner helpers, dashboard widgets (progress rings, sticky notes, charts), API configs, and overlapping *Northstar*/*HelioHealth*/*Aurora* seed data. **Unique & Preserved**: Client Brief Wizard, AI Brief Analysis, Clarifications Q&A, Specialist Shortlist/Comparison, Annotation Canvas; Freelancer Invitations, Grounded Proposal Builder + Fidelity Verifier, Team Workspace, Milestone Board + Preview Uploader, AI Interpretation Panel, Scope Watch, Public Reputation Profile, Sprint Mini-Kanban. |
| **6** | **Which existing routes should be preserved?** | All Client workflows under `/client/*`, all Freelancer workflows under `/freelancer/*`, unified entry/auth at `/`, `/login`, `/register`, `/forgot-password`, and legacy bare-path redirects. |
| **7** | **Are Freelancer login & registration implemented and reachable?** | **Implemented, unreachable.** Existing developer auth/onboarding screens are wired to port `3001`, which is not running or exposed. |
| **8** | **Why does the preview only expose Client login?** | AI Studio exposes one port (`3000`) running the Client app, whose root page redirects straight to Client `/login` or `/dashboard`. |
| **9** | **What prevents judges from accessing the Freelancer interface?** | Port `3001` is unexposed, there is no dual-persona entry screen, no Demo Freelancer trigger, and no shared auth or data store. |
| **10** | **Safest migration path (Approach A vs. Approach B)?** | **Approach B (One Unified Next.js App)** is decisively safer and faster for Round 2: native single-port `standalone` fit, single-origin Supabase auth and shared workspace state, zero proxy fragility, and high reuse of existing components. |

---

## 2. User Experience & Visual Identity Preservation

- **Preserve Existing Midnight Glass Visual System**: Keep the existing CSS tokens (`--br-*`), Theme Studio, shadcn/Radix components, annotation canvas, preview uploader, milestone cards, and brief/proposal views intact without an unsolicited visual redesign.
- **Unified Entry Page (`/`)**: Presents all six required entry paths cleanly across two balanced persona panels:
  - **Client**: *Login as Client* (`/login?role=client`), *Sign up as Client* (`/register?role=client`), and *Explore Demo as Client (For Judging)*.
  - **Freelancer**: *Login as Freelancer* (`/login?role=freelancer`), *Sign up as Freelancer* (`/register?role=freelancer`), and *Explore Demo as Freelancer (For Judging)*.
- **Persona-Identified Auth (`/login`, `/register`, `/forgot-password`)**:
  - Uses **Supabase Auth** exclusively for real user accounts (sign in, sign up storing authoritative `role` in profile metadata, password reset). No custom password fallback auth is introduced.
  - Clearly separates production Supabase sign-in from **Judging Demo Access**, and guides users transparently if Supabase env vars have not yet been configured in a development preview.
- **Restricted Judging Demo Sessions & Topbar Switcher**:
  - Launching **Explore Demo as Client** or **Explore Demo as Freelancer** enters a restricted, non-privileged demo session (`Elena Vance` or `Marcus Lindqvist`) bound to the shared *Northstar Treasury Client Portal v2* project without manual registration or admin credentials.
  - A compact single-line **Demo Persona Switcher** renders in the topbar **only for demo sessions**, switching directly between Client and Freelancer views of the same live project.

---

## 3. Component-Verified Canonical Schema & Persistence Strategy

### 3.1 System Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│               BriefReady Unified Next.js App (Port 3000)                │
├─────────────────────────────────────────────────────────────────────────┤
│  Unified Entry ( / )  &  Persona Auth ( /login, /register, /forgot )    │
│  • Supabase Auth (production accounts, authoritative profile role)      │
│  • Restricted Judging Demo Launcher (Client & Freelancer demo sessions) │
├───────────────────────────────────┬─────────────────────────────────────┤
│                                   ▼                                     │
│             Canonical Workspace Provider & Role Guard                   │
│             • Strict /client/* vs /freelancer/* access enforcement      │
│             • One canonical data model preserving all component fields  │
├───────────────────────────────────┬─────────────────────────────────────┤
│                                   ▼                                     │
│                       Persistence Adapter Layer                         │
│  ┌──────────────────────────────┐   ┌────────────────────────────────┐  │
│  │ PRIMARY (Deployed Judging):  │   │ DEV / DEMO-ONLY FALLBACK:      │  │
│  │ Supabase Auth & PostgreSQL   │   │ (Only when Supabase env unset) │  │
│  │ • Real cross-session, multi- │   │ • Browser localStorage +       │  │
│  │   browser & incognito sync   │   │   same-browser Broadcast sync  │  │
│  │ • RLS-enforced tables + SQL  │   │ • Explicitly labelled banner   │  │
│  │   migration & seed script    │   │   stating non-cross-device     │  │
│  └──────────────────────────────┘   └────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Component-Verified MVP Schema Compatibility (Extended — Zero Feature Loss)

Inspection of the existing Client and Freelancer Stage 1 components confirmed the exact fields that MUST be preserved across the 5 MVP entities so existing components operate at 100% fidelity without simplification:

1. **`profiles` (Authoritative Role & Identity)**:
   - Shared: `id`, `email`, `fullName`, `role` (`"client" | "freelancer"`), `avatarColor`, `timezone`, `bio`, `onboarded`, `emailVerified`.
   - Role extensions preserved: Client (`company`, `roleTitle`, `industry`, `teamSize`, `preferredCadence`, notification/privacy prefs) and Freelancer (`title`, `skills`, `specializations`, `experienceLevel`, `portfolioLinks`, `preferredCategories`, `availability`, `responseTime`, platform-derived `projectsAccepted`, `projectsFinishedAllApproved`, `rating`, `ratingCount`).
2. **`projects` (Canonical Project Record)**:
   - Shared: `id`, `title`, `category`, `status` (`"brief_analysis" | "clarification_needed" | "matching" | "in_progress" | "awaiting_approval" | "completed"`), `clientId`, `clientName`, `clientCompany`, `leadFreelancerId`, `currentPhase`, `briefVersion`, `summary`, `originalBriefText`, `targetStartDate`, `targetEndDate`, `cadence`, `clarityScore`, `createdAt`, `updatedAt`.
   - Preserved nested arrays for existing views: `requirements`, `clarifications`, `expectedDeliverables`, `technicalConstraints`, `references`, `attachments`, `shortlistedFreelancerIds`, `selectedFreelancerId`, `teamMembers`, `scopeChangeRequests`.
3. **`milestones` (Sequential Phase-Gated Deliverables)**:
   - Preserved fields: `id`, `projectId`, `phaseNumber`, `phaseTitle`, `title` (unified with Developer `name`), `description`, `assignedOwner` (unified with Client `assignedSpecialist`), `dueDate`, `status` (canonical `"Not Started" | "In Progress" | "In Review" | "Approved"`), `progress` (auto-recalculated from deliverable toggles), `deliverables` (`{ id, label, completed }[]`), `activePreviewId` (unified `reviewScreenshotId` / `previewId`), `submittedAt`, `approvedAt`, `clientFeedbackNote` (unified Client `changeRequestNote` + Developer `clientFeedback`).
   - Preserved actions: Freelancer `Define New Milestone`, `Toggle Deliverable`, `Start Work`, `Attach Preview` (auto-moves to `In Review`), `Mark Ready for Client Review`; Client `Toggle Deliverable`, `Open Visual Review`, `Request Changes` (records `clientFeedbackNote`, moves to `In Progress`, keeps next phase locked), `Approve Milestone` (marks `Approved`, sets `progress: 100`, unlocks Phase `N+1` from `Not Started` → `In Progress`).
4. **`review_previews` (Versioned Preview Assets)**:
   - Preserved fields: `id`, `projectId`, `milestoneId`, `title`, `version` (`v2.4`, `v2.5`, etc.), `imageUrl`, `livePreviewUrl` (validated optional sandbox URL for Developer's `Live Preview URL` tab), `viewport` (used by Client `VisualReviewView`), `kind` (`"screenshot" | "image" | "preview-file"`), `uploadedBy`, `uploadedAt`.
   - Preserved versioning behavior: Uploading an updated preview appends a new versioned preview linked to the milestone and immediately appears in both Client's preview dropdown and Freelancer's preview selector.
5. **`visual_annotations` (Pin & Region Feedback + Non-Binding AI Interpretation)**:
   - Preserved fields: `id`, `previewId` (compatible with Client `screenshotId`), `projectId`, `milestoneId`, `indexNumber`, `shape` (`"pin" | "region"`), `x`, `y`, `width`, `height`, `authorName`, `authorRole` (`"Client" | "Specialist"`), `comment`, `createdAt`, `status` (`"Open" | "Interpreted" | "Accepted" | "Resolved"`), and full `aiInterpretation` preserving **both** Client and Developer fields: `summary`, `proposedAction`, `affectedComponent`, `impactLevel` (`"Low" | "Medium" | "High"`), `briefContextRef`, `isAiSuggestion: true`, `specialistDecision` (`"pending" | "accepted" | "edited" | "rejected"`), `specialistNote`.
   - Preserved behavior: Client pin clicking & region dragging, out-of-scope keyword detection banner, Freelancer Accept / Edit / Reject AI interpretation workflow, Freelancer `Mark Feedback Resolved`, and live reflection of status and edited specialist notes on both sides.

### 3.3 Supabase Judging Priority & Honest Fallback Disclosure

- **Deployed Judging Target (Supabase)**: Provide a clean idempotent Supabase SQL schema + RLS policy + canonical *Northstar* demo seed script so configuring `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` immediately enables real cross-session, multi-browser, and incognito synchronization for both real accounts and the two restricted judging demo accounts.
- **Development / Local Demo Fallback**: When Supabase env vars are not yet configured, the app operates in a **clearly labelled Development / Local Demo Mode** backed by a single shared browser storage key + `BroadcastChannel` cross-tab sync, with an explicit notice stating that cross-device / incognito sync requires Supabase configuration. In-memory Next.js server state is **never** treated as persistent storage.

### 3.4 Security & Access Safeguards

- Production accounts authenticate exclusively via Supabase Auth; judging demo sessions are isolated, non-privileged, and expose zero admin credentials or service-role keys.
- `/client/*` and `/freelancer/*` layouts enforce authoritative role boundaries; live preview URLs and file uploads are strictly validated (`http:`/`https:` allowlist, blocking `javascript:`/`data:` and private/loopback hosts).

---

## 4. Staged Execution Plan & Mandatory Checkpoints

### Stage 0: Backup Commit & Repository Verification *(First Execution Step)*
- Inspect `git status` and create a clean backup commit capturing the current working repository state before any migration edits.
- Confirm the original developer directory (`frontend/developer`) is preserved completely untouched as a read-only backup.
- Report Stage 0 checkpoint status (git commit hash, clean state verification, preserved backup confirmation) before starting Stage 1.

### Stage 1: Core End-to-End MVP Workflow *(Mandatory Gate Before Stage 2)*
1. Add `@supabase/supabase-js` to the unified app, copy shared developer mockup SVGs into `public/mockups/`, and add the Supabase SQL migration + demo seed script alongside the unified Supabase + clearly labelled local demo persistence adapter.
2. Implement the unified **Session & Canonical Workspace Provider** preserving all verified schema fields above.
3. Build the **Unified Entry Page (`/`)** with all 6 persona actions, persona-aware **`/login`**, **`/register`**, and **`/forgot-password`** screens (Supabase Auth only + clear demo separation), and the **Demo-Only Topbar Persona Switcher**.
4. Wire Stage 1 core routes under `/client/*` and `/freelancer/*` reusing existing working components without unnecessary rewrites:
   - **Client MVP**: `/client/dashboard`, `/client/projects`, `/client/projects/[id]`, `/client/milestones`, `/client/visual-review`, `/client/projects/[id]/review`.
   - **Freelancer MVP**: `/freelancer/dashboard`, `/freelancer/projects`, `/freelancer/projects/[id]`, `/freelancer/milestones` (with Preview Uploader), `/freelancer/reviews` (with Annotation Viewer & AI Interpretation Panel).
5. **Stage 1 Mandatory Checkpoint (Hard Gate)**:
   - Run `tsc --noEmit`, `npm run lint`, and `npm run build` (must pass with zero errors).
   - Verify the complete end-to-end loop live:
     1. Unified `/` entry → **Explore Demo as Freelancer** → open *Northstar Treasury Client Portal v2* → toggle deliverable & attach new preview version (`In Review`).
     2. Switch to **Demo Client** → inspect the newly submitted preview → add pin/region annotation → test **Request Changes** (note appears on Freelancer milestone, stays locked) and **Approve Milestone** (marks `Approved`, unlocks Phase 3).
     3. Switch back to **Demo Freelancer** → inspect new client annotation → Accept/Edit/Reject AI suggestion & click **Mark Feedback Resolved** → confirm both Client and Freelancer reflect synchronized annotations, preview versions, and milestone statuses.
   - Report completed work, modified files, check/test results, and remaining issues. **Do not start Stage 2 until Stage 1 passes completely.**

### Stage 2: Incremental Migration of Remaining Existing Modules
Only after Stage 1 passes its checkpoint:
- **Batch 2A**: Client Brief Intake Wizard, AI Brief Analysis, Clarifications Q&A, Specialist Shortlist + Freelancer Invitations & Grounded Proposal Builder.
- **Batch 2B**: Shared Messaging, Scope Watch & Client Scope Change Alerts, Team Workspace, Notifications, Onboarding, Reputation Profile, and Settings.
- **Stage 2 Mandatory Checkpoint**: Run `tsc --noEmit`, `npm run lint`, `npm run build`, verify Stage 1 workflow remains intact, verify Stage 2 cross-persona sync, and report full checkpoint status.

### Stage 3: Legacy Redirects & Final Acceptance Verification
- Add role-aware redirects for legacy bare routes (`/dashboard`, `/projects`, `/milestones`, `/messages`, `/notifications`, `/settings`, etc.) without breaking existing links.
- Keep the original backup developer directory untouched; remove temporary scaffolding only after replacements are verified.
- **Stage 3 Mandatory Checkpoint**: Run full `tsc --noEmit`, `npm run lint`, `npm run build`, restart port `3000`, verify deployed URL behavior across separate browser sessions and incognito windows (noting Supabase env status clearly), and report final acceptance results.

---

## 5. Final Acceptance Criteria (Round 2 Signoff)

- [ ] **One Entry Point**: `/` exposes Login/Sign up for Client, Login/Sign up for Freelancer, Explore Demo as Client (For Judging), and Explore Demo as Freelancer (For Judging).
- [ ] **Both Personas Accessible**: `/client/*` and `/freelancer/*` run inside one Next.js app on port `3000` with authoritative role guards.
- [ ] **Restricted Judging Demo**: Two non-privileged demo sessions accessible without registration, with topbar switching during demo sessions and zero admin credentials exposed.
- [ ] **One Shared Flagship Project**: Both personas operate on the same *Northstar Treasury Client Portal v2* record with full annotation, preview versioning, deliverable, and milestone parity.
- [ ] **End-to-End Synchronized Workflow**: Freelancer preview upload → Client annotation + Request Changes/Approve → Freelancer response & resolution → synchronized milestone status and phase unlock on both sides.
- [ ] **Supabase-Ready Persistence & Honest Fallback**: Supabase Auth + PostgreSQL schema/seed ready for real cross-session/incognito judging persistence; localStorage fallback strictly labelled as dev/demo-only when Supabase env vars are absent.
- [ ] **Deployed Verification**: Tested across separate browser sessions and incognito windows with full checkpoint reporting.
