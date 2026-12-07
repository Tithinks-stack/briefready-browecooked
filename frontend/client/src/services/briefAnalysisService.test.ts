import test from "node:test";
import assert from "node:assert/strict";
import {
  applyClarificationAnswerToProject,
  deriveDeliverablesChecklist,
  reanalyzeEditedProjectBrief,
  runMockBriefAnalysis,
} from "./briefAnalysisService";
import type { Project } from "../types";

const TRAVEL_BRIEF =
  "Build me a 3d website for my travel company Travista and it should be easy to navigate through and the bookings interface and meetings waitlist should be the clear ones...will be paid as per quality of website";

function makeProject(
  id: string,
  briefText: string,
  expectedDeliverables: string[] = [],
  technicalConstraints: string[] = []
): Project {
  const analysis = runMockBriefAnalysis(
    id,
    briefText,
    expectedDeliverables,
    technicalConstraints
  );

  return {
    id,
    title: "Test Project",
    category: "Website · Travel",
    status: "brief_analysis",
    createdAt: "2026-12-07T00:00:00.000Z",
    updatedAt: "2026-12-07T00:00:00.000Z",
    targetStartDate: "2026-12-10",
    targetEndDate: "2027-01-10",
    cadence: "Weekly gated milestone review",
    originalBriefText: briefText,
    summary: briefText,
    expectedDeliverables,
    technicalConstraints,
    references: [],
    attachments: [],
    clarityScore: analysis.clarityScore,
    isMockedAiAnalysis: true,
    requirements: analysis.requirements,
    clarifications: analysis.clarifications,
    deliverablesChecklist: analysis.deliverablesChecklist,
    shortlistedFreelancerIds: ["fl-1", "fl-2"],
    selectedFreelancerId: undefined,
    teamRoster: [],
    milestones: [],
    scopeChangeRequests: [],
  };
}

test("1 & 2. Clear simple website brief generates relevant checklist items with explicit requirements Confirmed", () => {
  const analysis = runMockBriefAnalysis("proj-1", TRAVEL_BRIEF, [], []);

  const confirmedChecklist = analysis.deliverablesChecklist.filter(
    (item) => item.status === "confirmed"
  );
  assert.ok(
    confirmedChecklist.some((i) => i.title.toLowerCase().includes("travel company website")),
    "Should include travel company website as confirmed deliverable"
  );
  assert.ok(
    confirmedChecklist.some((i) => i.title.toLowerCase().includes("easy-to-navigate")),
    "Should include easy-to-navigate website as confirmed deliverable"
  );
  assert.ok(
    confirmedChecklist.some((i) => i.title.toLowerCase().includes("booking")),
    "Should include booking interface as confirmed deliverable"
  );
  assert.ok(
    confirmedChecklist.some((i) => i.title.toLowerCase().includes("waitlist")),
    "Should include meetings waitlist as confirmed deliverable"
  );
});

test("3. Inferred deliverables are never marked Confirmed", () => {
  const analysis = runMockBriefAnalysis("proj-2", TRAVEL_BRIEF, [], []);
  const mobileItem = analysis.deliverablesChecklist.find((item) =>
    item.title.toLowerCase().includes("mobile")
  );
  assert.ok(mobileItem, "Suggested mobile-friendly item should be present when omitted");
  assert.equal(mobileItem.status, "suggested");

  const threeDItem = analysis.deliverablesChecklist.find((item) =>
    item.title.toLowerCase().includes("3d")
  );
  assert.ok(threeDItem, "Ambiguous 3D request should appear as needs_confirmation");
  assert.equal(threeDItem.status, "needs_confirmation");
});

test("4. Unsupported deliverables are not invented on a vague brief", () => {
  const analysis = runMockBriefAnalysis("proj-vague", "Make me a cool site.", [], []);
  assert.equal(
    analysis.deliverablesChecklist.length,
    0,
    "Vague brief must not fabricate concrete checklist deliverables"
  );
  assert.ok(
    analysis.requirements.some((r) => r.category === "unclear"),
    "Vague brief should flag that more detail is needed"
  );
});

test("5. Vague brief generates useful, non-technical clarification questions", () => {
  const analysis = runMockBriefAnalysis("proj-vague2", "Build something nice for my brand.", [], []);
  assert.ok(analysis.clarifications.length >= 1);
  const combined = analysis.clarifications.map((c) => `${c.question} ${c.rationale}`).join(" ");
  assert.match(combined, /visitors|customers|do|built/i);
  assert.doesNotMatch(combined, /SSO|SAML|Okta|Next\.js PR|Figma Token|Storybook/i);
});

test("6 & 7. Travel website brief avoids enterprise workspace jargon and technical developer terms", () => {
  const analysis = runMockBriefAnalysis("proj-travel", TRAVEL_BRIEF, [], []);
  const serialized = JSON.stringify({
    requirements: analysis.requirements,
    clarifications: analysis.clarifications,
    deliverablesChecklist: analysis.deliverablesChecklist,
  });

  const forbiddenTerms = [
    "Access Control",
    "User Roles & Authentication Model",
    "Permission Boundaries",
    "SSO",
    "SAML",
    "Okta",
    "Device & Viewport Breakpoint Priority",
    "Mobile Parity",
    "Figma Tokens",
    "Storybook",
    "Production Next.js PRs",
    "Core Product Objective",
  ];

  for (const term of forbiddenTerms) {
    assert.equal(
      serialized.includes(term),
      false,
      `Output must not expose technical/enterprise phrase: ${term}`
    );
  }
});

test("8. Clarification counts are accurate and cleanly distinct from requirement counts", () => {
  const analysis = runMockBriefAnalysis("proj-counts", TRAVEL_BRIEF, [], []);
  const reqCount = analysis.requirements.length;
  const openClarCount = analysis.clarifications.filter((c) => !c.answer).length;

  assert.ok(reqCount >= 1);
  assert.ok(openClarCount >= 1);
  // Confirmed requirements can differ from open clarification question count
  const unclearAndMissing = analysis.requirements.filter(
    (r) => r.category === "unclear" || r.category === "missing"
  ).length;
  assert.notEqual(
    reqCount,
    openClarCount,
    "Total requirements count stays distinct from clarification question count"
  );
  assert.ok(unclearAndMissing >= 1);
});

test("9. Editing original brief re-analyzes and updates deliverables checklist without stale items", () => {
  const project = makeProject("proj-edit", TRAVEL_BRIEF);
  assert.ok(
    project.deliverablesChecklist?.some((d) => d.title.toLowerCase().includes("3d"))
  );

  const editedBrief =
    "Build a clean online store website where customers can browse handmade ceramics, pay online, and browse smoothly on mobile phones.";
  const patch = reanalyzeEditedProjectBrief(project, editedBrief);

  assert.equal(patch.originalBriefText, editedBrief);
  assert.equal(
    patch.deliverablesChecklist?.some((d) => d.title.toLowerCase().includes("3d")),
    false,
    "Removed 3D requirement must not persist as a stale checklist item after edit"
  );
  assert.ok(
    patch.deliverablesChecklist?.some(
      (d) => d.status === "confirmed" && d.title.toLowerCase().includes("store")
    )
  );
  assert.ok(
    patch.deliverablesChecklist?.some(
      (d) => d.status === "confirmed" && d.title.toLowerCase().includes("mobile")
    ),
    "Explicit mobile mention turns mobile support into confirmed"
  );
});

test("10. Answering clarification questions updates linked requirement and checklist status", () => {
  const project = makeProject("proj-answer", TRAVEL_BRIEF);
  const threeDQuestion = project.clarifications.find((c) =>
    c.question.toLowerCase().includes("3d")
  );
  assert.ok(threeDQuestion, "Should generate a clarification question about 3D");

  const answerText = "Subtle 3D hero animations and interactive destination cards.";
  const patch = applyClarificationAnswerToProject(project, threeDQuestion.id, answerText);

  const updatedReq = patch.requirements.find(
    (r) => r.id === threeDQuestion.requirementId
  );
  assert.ok(updatedReq);
  assert.equal(updatedReq.category, "confirmed");
  assert.equal(updatedReq.clarificationAnswer, answerText);

  const updatedChecklistItem = patch.deliverablesChecklist?.find(
    (item) => item.relatedRequirementId === threeDQuestion.requirementId
  );
  assert.ok(updatedChecklistItem);
  assert.equal(updatedChecklistItem.status, "confirmed");
  assert.equal(updatedChecklistItem.supportingQuote, answerText);
});

test("11. Confirmed requirements retain exact verbatim supporting quotations from the brief", () => {
  const analysis = runMockBriefAnalysis("proj-quotes", TRAVEL_BRIEF, [], []);
  const confirmedReqs = analysis.requirements.filter((r) => r.category === "confirmed");
  assert.ok(confirmedReqs.length >= 3);

  for (const req of confirmedReqs) {
    assert.ok(req.supportingQuote, `Confirmed req ${req.title} must carry supportingQuote`);
    assert.equal(
      TRAVEL_BRIEF.includes(req.supportingQuote),
      true,
      `Quote "${req.supportingQuote}" must appear verbatim inside original brief`
    );
  }
});

test("12. Existing project-specific matching fields remain intact", () => {
  const project = makeProject("proj-match", TRAVEL_BRIEF, ["Company website"]);
  assert.ok(Array.isArray(project.shortlistedFreelancerIds));
  assert.equal(project.shortlistedFreelancerIds.length, 2);
  assert.ok(Array.isArray(project.requirements));
  assert.equal(project.category, "Website · Travel");
});

test("13 & 14. Clean workspace initialization isolates real accounts from demo fixtures and preserves derived checklist on reload", async () => {
  const { loadInitialWorkspaceData } = await import(
    "./clientWorkspaceService"
  );
  const freshWorkspace = loadInitialWorkspaceData();
  assert.equal(freshWorkspace.projects.length, 0);
  assert.equal(freshWorkspace.freelancers.length, 0);
  assert.equal(freshWorkspace.profile.name, "");

  // Simulate reloading a persisted project snapshot where only structured fields were saved
  const persistedProject = makeProject("proj-persist", TRAVEL_BRIEF);
  const derivedOnReload = deriveDeliverablesChecklist({
    projectId: persistedProject.id,
    originalBrief: persistedProject.originalBriefText,
    requirements: persistedProject.requirements,
    clarifications: persistedProject.clarifications,
    expectedDeliverables: persistedProject.expectedDeliverables,
  });

  assert.deepEqual(
    derivedOnReload.map((i) => ({ title: i.title, status: i.status })),
    persistedProject.deliverablesChecklist?.map((i) => ({
      title: i.title,
      status: i.status,
    }))
  );
});
