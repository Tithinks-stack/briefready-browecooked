import {
  AnnotationAIInterpretation,
  BriefRequirement,
  ClarificationQuestion,
} from "@/types";

export interface BriefAnalysisOutput {
  requirements: BriefRequirement[];
  clarifications: ClarificationQuestion[];
  clarityScore: number;
  isMockedAi: true;
}

/**
 * Simulates BriefReady's AI Brief Extraction on the client prototype.
 * Strictly enforces the PRD rule:
 * - Every `confirmed` requirement MUST carry an exact verbatim `supportingQuote` present in `originalBrief`.
 * - Assumptions or missing details are strictly placed under `unclear` or `missing`.
 */
export function runMockBriefAnalysis(
  projectId: string,
  originalBrief: string,
  deliverables: string[],
  technicalConstraints: string[]
): BriefAnalysisOutput {
  const cleaned = originalBrief.trim();
  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12);

  const requirements: BriefRequirement[] = [];
  const clarifications: ClarificationQuestion[] = [];

  // Extract Confirmed items using exact verbatim sentences from originalBrief
  sentences.slice(0, 3).forEach((sentence, idx) => {
    requirements.push({
      id: `req-${projectId}-c-${idx + 1}`,
      title:
        idx === 0
          ? "Core Product Objective"
          : idx === 1
            ? "Primary User Workflow"
            : "Explicit Scope Constraint",
      description: `Verified directly from your submitted brief statement #${idx + 1}.`,
      category: "confirmed",
      supportingQuote: sentence,
      domainTag: idx === 0 ? "Core Scope" : idx === 1 ? "Workflow" : "Constraint",
    });
  });

  if (requirements.length === 0 && cleaned.length > 0) {
    requirements.push({
      id: `req-${projectId}-c-1`,
      title: "Initial Client Request",
      description: "Captured directly from your brief text.",
      category: "confirmed",
      supportingQuote: cleaned,
      domainTag: "Core Scope",
    });
  }

  // Detect potential unclear or missing areas honestly
  const lower = cleaned.toLowerCase();

  if (!lower.includes("auth") && !lower.includes("sso") && !lower.includes("role")) {
    const reqId = `req-${projectId}-m-auth`;
    requirements.push({
      id: reqId,
      title: "User Roles & Authentication Model",
      description: "Your brief does not specify user roles, SSO, or permission boundaries.",
      category: "missing",
      clarificationNote:
        "Specialists need to know whether multiple permission tiers (e.g., Admin, Reviewer, Viewer) are required.",
      aiSuggestion:
        "Suggested baseline (not confirmed): Standard email + role-based Workspace Admin vs Member split.",
      domainTag: "Access Control",
    });
    clarifications.push({
      id: `clar-${projectId}-1`,
      projectId,
      requirementId: reqId,
      question: "Which user roles and authentication method should be supported in v1?",
      rationale: "Prevents rework in navigation guards and approval permissions.",
      priority: "high",
      sourceCategory: "missing",
      suggestedOptions: [
        "Single Client Admin role",
        "Admin + Team Reviewer roles",
        "Enterprise SSO (SAML/Okta)",
      ],
    });
  }

  if (!lower.includes("mobile") && !lower.includes("responsive") && !lower.includes("tablet")) {
    const reqId = `req-${projectId}-u-resp`;
    requirements.push({
      id: reqId,
      title: "Device & Viewport Breakpoint Priority",
      description: "Target devices (desktop-first vs mobile companion) are not explicitly stated.",
      category: "unclear",
      clarificationNote:
        "Clarify whether mobile parity is needed for all workflows or only review/approval views.",
      aiSuggestion:
        "Suggested baseline (not confirmed): Desktop-optimized workspace with responsive tablet/mobile review views.",
      domainTag: "Responsiveness",
    });
    clarifications.push({
      id: `clar-${projectId}-2`,
      projectId,
      requirementId: reqId,
      question: "Do all workflows need full mobile support, or is desktop primary with mobile review?",
      rationale: "Impacts data-table and visual review canvas interactions.",
      priority: "medium",
      sourceCategory: "unclear",
      suggestedOptions: [
        "Desktop-first + responsive tablet/mobile views",
        "Mobile-first experience",
        "Desktop web only",
      ],
    });
  }

  if (deliverables.length < 2 || technicalConstraints.length === 0) {
    const reqId = `req-${projectId}-m-handoff`;
    requirements.push({
      id: reqId,
      title: "Acceptance Criteria & Handoff Format",
      description: "Exact handoff format (Figma tokens, Storybook, or production Next.js PRs) needs confirmation.",
      category: "missing",
      clarificationNote:
        "Define what constitutes 'Done' for final milestone signoff (repository PR, design tokens, or QA checklist).",
      domainTag: "Handoff",
    });
    clarifications.push({
      id: `clar-${projectId}-3`,
      projectId,
      requirementId: reqId,
      question: "What handoff artifacts do you expect at final milestone approval?",
      rationale: "Aligns specialist deliverable checklists before Phase 1 begins.",
      priority: "medium",
      sourceCategory: "missing",
      suggestedOptions: [
        "Next.js TypeScript repository + README",
        "Figma design system + interactive prototype",
        "Both design files and production frontend PR",
      ],
    });
  }

  // Ensure at least one unclear/missing question if brief was very thorough
  if (clarifications.length === 0) {
    const reqId = `req-${projectId}-u-edge`;
    requirements.push({
      id: reqId,
      title: "Edge-Case & Empty State Expectations",
      description: "Brief covers core happy paths; error/empty state handling expectations can be confirmed.",
      category: "unclear",
      clarificationNote: "Confirm if custom illustrations or standard inline states are preferred.",
      domainTag: "UX Polish",
    });
    clarifications.push({
      id: `clar-${projectId}-edge`,
      projectId,
      requirementId: reqId,
      question: "Are there specific compliance, localization, or edge-case states we should prioritize in Phase 1?",
      rationale: "Helps the matched specialist scope Phase 1 milestones accurately.",
      priority: "low",
      sourceCategory: "unclear",
    });
  }

  const confirmedCount = requirements.filter((r) => r.category === "confirmed").length;
  const total = requirements.length || 1;
  const clarityScore = Math.min(92, Math.max(48, Math.round((confirmedCount / total) * 100)));

  return {
    requirements,
    clarifications,
    clarityScore,
    isMockedAi: true,
  };
}

/**
 * Generates a mocked AI interpretation suggestion for a newly placed client visual annotation.
 * Explicitly marked `isAiSuggestion: true` and `specialistReviewState: "pending_specialist"`.
 */
export function generateMockAnnotationInterpretation(
  comment: string
): AnnotationAIInterpretation {
  const trimmed = comment.trim();
  const isContrastOrColor = /contrast|border|color|dark|bright|opacity|faint/i.test(trimmed);
  const isInteraction = /click|hover|tooltip|filter|modal|dropdown|button|redirect/i.test(trimmed);
  const isScopeRisk = /real-time|live feed|payment|billing|stripe|bloomberg|ai chat/i.test(trimmed);

  return {
    summary: isContrastOrColor
      ? "Adjust visual token contrast and surface border visibility for this UI element."
      : isInteraction
        ? "Add interactive state or navigation behavior to the highlighted interface region."
        : `Implement requested visual/copy refinement: "${trimmed.slice(0, 90)}${trimmed.length > 90 ? "..." : ""}"`,
    proposedAction: isContrastOrColor
      ? "Refine Tailwind border/foreground contrast tokens to meet WCAG AA visibility on #111B30 surfaces."
      : isInteraction
        ? "Wire click/hover handler and accessible focus ring to the annotated component."
        : "Update component layout and copy inside the milestone branch and upload refreshed preview.",
    affectedComponent: isContrastOrColor
      ? "SurfaceTokens / VisualComponent"
      : isInteraction
        ? "InteractivePanel / ActionTrigger"
        : "MilestoneViewSection",
    impactLevel: isScopeRisk ? "High" : isInteraction ? "Medium" : "Low",
    isAiSuggestion: true,
    specialistReviewState: "pending_specialist",
  };
}
