import {
  DeveloperProposal,
  ProjectInvitation,
  ProposalFidelityCheck,
  ScopeClassification,
} from "@/types";

/**
 * Verifies proposal draft fidelity against the invitation's master brief.
 * Ensures:
 * - Confirmed requirements remain referenced without alteration
 * - Open questions from Unclear / Missing items remain acknowledged
 * - Flags suspicious invented claims (e.g., fabricated pricing, guaranteed unconfirmed dates, unmentioned deliverables)
 */
export function verifyProposalFidelity(
  invitation: ProjectInvitation,
  summary: string,
  approachSteps: string[],
  preservedConfirmedFacts: string[],
  acknowledgedOpenQuestions: string[]
): ProposalFidelityCheck {
  const warnings: string[] = [];
  const combinedText = `${summary} ${approachSteps.join(" ")}`.toLowerCase();

  const totalConfirmed = invitation.confirmedRequirements.length;
  const confirmedPreserved = preservedConfirmedFacts.filter((fact) =>
    invitation.confirmedRequirements.some(
      (r) => r.supportingQuote === fact || r.title === fact
    )
  ).length;

  if (confirmedPreserved < totalConfirmed) {
    warnings.push(
      `Only ${confirmedPreserved} of ${totalConfirmed} Confirmed brief facts are anchored in your proposal.`
    );
  }

  const openItems = [
    ...invitation.unclearRequirements,
    ...invitation.missingInformation,
  ];
  const totalOpen = openItems.length;
  const openPreserved = acknowledgedOpenQuestions.length;

  if (totalOpen > 0 && openPreserved === 0) {
    warnings.push(
      "Open unclear/missing items from the master brief are not acknowledged. Do not assume unconfirmed specs."
    );
  }

  if (
    /\b(free|unlimited revisions|guarantee|24\/7 sla|penalties)\b/i.test(
      combinedText
    )
  ) {
    warnings.push(
      "Detected potential unconfirmed commitment language (e.g., 'unlimited revisions' or '24/7 SLA') not present in the master brief."
    );
  }

  if (summary.trim().length < 40) {
    warnings.push("Proposal summary is too brief to verify fidelity cleanly.");
  }

  return {
    passed: warnings.length === 0,
    warnings,
    confirmedFactsPreserved: confirmedPreserved,
    totalConfirmedFacts: totalConfirmed,
    openQuestionsPreserved: openPreserved,
    totalOpenQuestions: totalOpen,
  };
}

/**
 * Generates an AI-assisted proposal draft (Prototype simulation) strictly grounded in
 * the invitation's Confirmed quotes and open questions.
 */
export function generateGroundedProposalDraft(
  invitation: ProjectInvitation,
  freelancerBio: string
): Omit<DeveloperProposal, "id" | "status" | "submittedAt"> {
  const confirmedQuotes = invitation.confirmedRequirements
    .map((r) => r.supportingQuote || r.title)
    .filter(Boolean);

  const openItems = [
    ...invitation.unclearRequirements.map((u) => `Unclear: ${u.title}`),
    ...invitation.missingInformation.map((m) => `Missing: ${m.title}`),
  ];

  const summary = `Proposal for ${invitation.projectTitle}: We will build directly against your confirmed requirements (${invitation.confirmedRequirements
    .map((r) => r.title)
    .join(", ")}) across sequential gated milestones, while keeping open items explicitly flagged for confirmation before implementation.`;

  const approachSteps = [
    `Phase 1: Foundation aligned to confirmed deliverables (${invitation.deliverablesChecklist
      .slice(0, 2)
      .join(" & ")})`,
    openItems.length > 0
      ? `Phase 2: Resolve open brief items (${openItems[0]}) prior to execution lock`
      : "Phase 2: Full visual review, annotation resolution, and final QA signoff",
  ];

  const fidelity = verifyProposalFidelity(
    invitation,
    summary,
    approachSteps,
    confirmedQuotes,
    openItems
  );

  return {
    invitationId: invitation.id,
    projectId: invitation.projectId,
    projectTitle: invitation.projectTitle,
    clientName: `${invitation.clientName} (${invitation.clientCompany})`,
    aiDraftNotice:
      "Prototype AI Draft: Grounded strictly in master brief Confirmed quotes & open questions. External LLM calls run server-side in production.",
    summary,
    relevantExperience: freelancerBio,
    approachSteps,
    preservedConfirmedFacts: confirmedQuotes,
    acknowledgedOpenQuestions: openItems,
    portfolioRefs: [],
    estimatedTimeline: invitation.targetTimeline,
    fidelity,
  };
}

/**
 * Mocked Scope Watch classifier for new client requests.
 */
export function classifyScopeRequestMock(
  requestText: string,
  confirmedQuotes: string[]
): {
  classification: ScopeClassification;
  matchingQuote?: string;
  reason: string;
} {
  const lower = requestText.toLowerCase();
  const isOutOfScope =
    /bloomberg|real-time|live feed|payment|billing|stripe|mobile app|sso|ai chatbot|automated trading/i.test(
      lower
    );
  const isClarification = /color|contrast|tooltip|clickable|label|copy|spacing|filter/i.test(
    lower
  );

  if (isOutOfScope) {
    return {
      classification: "New / out of scope",
      matchingQuote: confirmedQuotes[0],
      reason:
        "Introduces external data feeds, automation, or new functional modules not present in Confirmed quotes.",
    };
  }

  if (isClarification) {
    return {
      classification: "Clarification of existing item",
      matchingQuote: confirmedQuotes[0],
      reason:
        "Refines UI behavior or interaction detail of an already-confirmed deliverable.",
    };
  }

  return {
    classification: "Within scope",
    matchingQuote: confirmedQuotes[0],
    reason: "Matches confirmed brief scope without expanding deliverables or integrations.",
  };
}
