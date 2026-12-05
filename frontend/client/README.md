# BriefReady — Client Interface (`frontend/client`)

The **Client Interface** for BriefReady, built with Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Lucide React, Framer Motion, React Hook Form, and Zod using the **Midnight Glass** design system.

## Features Implemented

- **Authentication & Onboarding**: Client Login, Registration, Forgot Password, Onboarding & Client Profile Setup (mocked auth state persisted in `localStorage`).
- **Client Dashboard**: Active projects overview, status KPIs, upcoming milestones, recent activity, notifications preview, and quick project creation.
- **Guided Brief Intake (6-Step Wizard)**: Project Info, Description, References & Attachments, Requirements, Timeline & Expectations, Review & Submit.
- **AI Brief Analysis**: Strict separation of **Confirmed** (with exact supporting quote from the original brief), **Unclear**, and **Missing** items, plus AI-suggestion disclosures and editable brief view.
- **Clarification Questions**: Prioritized Q&A generated from Unclear & Missing items with editable answers and live Updated Brief preview.
- **Freelancer Matching**: Curated shortlist of ~5 matched specialists (no open marketplace/bidding), search/skill filters, profile preview, proposal preview, side-by-side comparison, and specialist selection.
- **Project Workspace & Milestones**: Phase-gated milestones (`Not Started`, `In Progress`, `In Review`, `Approved`), locked subsequent phases until approval, deliverable checklists, team roster, activity timeline, and direct messaging.
- **Scope Protection**: Explicit scope-change request alerts identifying affected confirmed requirements with Accept/Reject controls.
- **Visual Review & Annotation**: Interactive screenshot/mockup canvas supporting point pins and region/circle selection, annotation comments, status lifecycle (`Open`, `Interpreted`, `Accepted`, `Resolved`), and AI interpretation suggestions awaiting specialist review.
- **Messages, Notifications & Settings**: Full conversation inbox, 9-event notification centre with unread management, and client account/privacy/security settings.

## Running Locally

```bash
cd frontend/client
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Future Backend Integration

Service adapters in `src/services/` are structured to swap mock providers for:
- FastAPI REST endpoints (`NEXT_PUBLIC_API_URL`)
- Supabase Auth, PostgreSQL & Storage
- Gemini / LLM brief extraction & visual annotation interpretation
- Resend / SMTP notifications
