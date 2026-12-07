import type {
  AnnotationAIInterpretation,
  BriefRequirement,
  ClarificationQuestion,
  DeliverableChecklistItem,
  Project,
} from "../types";

export interface BriefAnalysisOutput {
  requirements: BriefRequirement[];
  clarifications: ClarificationQuestion[];
  deliverablesChecklist: DeliverableChecklistItem[];
  clarityScore: number;
  isMockedAi: true;
}

interface TextSpan {
  text: string;
  start: number;
  end: number;
}

const SPECIFIC_FEATURE_REGEX =
  /\b(website|web\s*app|app|portal|platform|store|shop|ecommerce|dashboard|landing\s*page|booking|bookings|reserve|reservation|waitlist|queue|meeting|meetings|consult|consultation|appointment|calendar|schedule|navigat|search|filter|checkout|payment|cart|chat|message|messaging|upload|portfolio|gallery|blog|map|3d|animation|form|enquiry|inquiry|crm|analytics|report|notification|profile|account|login|sign\s*in)\b/i;

const GENERIC_FILLER_BRIEF_REGEX =
  /^(make|build|create|design)\s+(me\s+)?(a|an)?\s*(nice|cool|good|great|awesome|modern|simple)?\s*(site|website|app|something|thing|page)\.?$/i;

/**
 * Splits a brief into natural spans using punctuation, ellipses, and coordinating
 * conjunctions while slicing directly from `originalBrief` so every extracted
 * quote is guaranteed to be a verbatim substring.
 */
function extractVerbatimSpans(originalBrief: string): TextSpan[] {
  const spans: TextSpan[] = [];
  const separator = /\s*(?:[.!?]+|\.\.\.|;|\n+|,\s*(?:and|but|also|plus)\s+|\s+(?:and then|as well as)\s+|\s+\band\b\s+(?=(?:it|the|we|you|users|visitors|customers|they|my|our|booking|bookings|meeting|meetings|will|should|must|can)\b))/gi;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = separator.exec(originalBrief)) !== null) {
    const rawSlice = originalBrief.slice(lastIndex, match.index);
    const trimmed = rawSlice.trim();
    if (trimmed.length >= 6) {
      const leadOffset = rawSlice.indexOf(trimmed);
      spans.push({
        text: trimmed,
        start: lastIndex + leadOffset,
        end: lastIndex + leadOffset + trimmed.length,
      });
    }
    lastIndex = match.index + match[0].length;
  }

  const tailRaw = originalBrief.slice(lastIndex);
  const tailTrimmed = tailRaw.trim();
  if (tailTrimmed.length >= 6) {
    const leadOffset = tailRaw.indexOf(tailTrimmed);
    spans.push({
      text: tailTrimmed,
      start: lastIndex + leadOffset,
      end: lastIndex + leadOffset + tailTrimmed.length,
    });
  }

  return spans;
}

function findExactQuote(
  originalBrief: string,
  spans: TextSpan[],
  pattern: RegExp
): string | undefined {
  for (const span of spans) {
    if (pattern.test(span.text) && originalBrief.includes(span.text)) {
      return span.text;
    }
  }
  const match = pattern.exec(originalBrief);
  if (match) {
    const start = Math.max(0, originalBrief.lastIndexOf(" ", Math.max(0, match.index - 24)) + 1);
    const nextDot = originalBrief.indexOf(".", match.index + match[0].length);
    const endCandidate =
      nextDot !== -1 && nextDot - start < 140
        ? nextDot
        : Math.min(originalBrief.length, match.index + match[0].length + 40);
    const slice = originalBrief.slice(start, endCandidate).trim();
    if (slice && originalBrief.includes(slice)) {
      return slice;
    }
  }
  return undefined;
}

function isBriefTooVagueForConcreteDeliverables(cleaned: string): boolean {
  if (cleaned.length < 30) return true;
  if (GENERIC_FILLER_BRIEF_REGEX.test(cleaned)) return true;
  const featureMatches = cleaned.match(
    new RegExp(SPECIFIC_FEATURE_REGEX.source, "gi")
  );
  const wordCount = cleaned.split(/\s+/).filter(Boolean).length;
  return wordCount < 10 && (!featureMatches || featureMatches.length <= 1);
}

function detectCoreSiteTitle(cleaned: string): string {
  const lower = cleaned.toLowerCase();
  if (/\btravel\b/.test(lower) && /\b(website|site|web)\b/.test(lower)) {
    return "Travel company website";
  }
  if (/\b(shop|store|ecommerce|e-commerce)\b/.test(lower)) {
    return "Online store website";
  }
  if (/\bportfolio\b/.test(lower)) {
    return "Portfolio website";
  }
  if (/\bportal\b/.test(lower)) {
    return "Client or user portal";
  }
  if (/\bdashboard\b/.test(lower)) {
    return "Web dashboard application";
  }
  if (/\bmobile\s*app\b/.test(lower)) {
    return "Mobile application";
  }
  if (/\b(web\s*app|platform|saas)\b/.test(lower)) {
    return "Web application";
  }
  return "Custom website";
}

function addDaysIso(days: number): string {
  void days;
  return new Date().toISOString();
}

export function calculateClarityScore(
  requirements: BriefRequirement[],
  clarifications: ClarificationQuestion[]
): number {
  if (requirements.length === 0) return 35;

  const confirmedCount = requirements.filter((r) => r.category === "confirmed").length;
  const unclearCount = requirements.filter((r) => r.category === "unclear").length;
  const answeredCount = clarifications.filter((c) => Boolean(c.answer?.trim())).length;
  const totalClarifications = clarifications.length;

  // Credit confirmed requirements plus partial credit for unclear items and answered questions
  const effectiveResolved = confirmedCount + unclearCount * 0.25 + answeredCount * 0.6;
  const denominator = Math.max(1, requirements.length + Math.max(0, totalClarifications - answeredCount) * 0.2);
  const raw = Math.round((effectiveResolved / denominator) * 100);
  return Math.min(96, Math.max(30, raw));
}

/**
 * Derives a clean, practical Deliverables Checklist directly from the project's
 * structured requirements, clarification status, and explicit client deliverables.
 *
 * Rules enforced:
 * - Only explicitly client-requested items grounded in the brief or answered clarifications are Confirmed.
 * - Ambiguous items become Needs Confirmation.
 * - Helpful non-requested recommendations become Suggested (never Confirmed).
 * - Vague briefs never invent fake deliverables.
 */
export function deriveDeliverablesChecklist(input: {
  projectId: string;
  originalBrief: string;
  requirements: BriefRequirement[];
  clarifications: ClarificationQuestion[];
  expectedDeliverables?: string[];
}): DeliverableChecklistItem[] {
  const {
    projectId,
    originalBrief,
    requirements,
    clarifications,
    expectedDeliverables = [],
  } = input;

  const cleaned = originalBrief.trim();
  if (!cleaned) return [];

  const checklist: DeliverableChecklistItem[] = [];
  const seenTitles = new Set<string>();

  const pushUnique = (item: DeliverableChecklistItem) => {
    const key = item.title.trim().toLowerCase();
    if (!key || seenTitles.has(key)) return;
    seenTitles.add(key);
    checklist.push(item);
  };

  const clarByReqId = new Map<string, ClarificationQuestion>();
  for (const c of clarifications) {
    if (c.requirementId) {
      clarByReqId.set(c.requirementId, c);
    }
  }

  for (const req of requirements) {
    const linkedClar =
      clarByReqId.get(req.id) ||
      clarifications.find((c) => c.id === req.resolvedByClarificationId);
    const hasClarAnswer = Boolean(
      req.clarificationAnswer?.trim() || linkedClar?.answer?.trim()
    );
    const openQuestion = linkedClar && !linkedClar.answer ? linkedClar : undefined;

    if (req.id.endsWith("-u-vague") && !hasClarAnswer) {
      continue;
    }

    if (req.category === "confirmed") {
      // Only create a deliverable when backed by verbatim evidence or explicit answer
      if (!req.supportingQuote && !req.clarificationAnswer) continue;

      const needsClarNote = Boolean(openQuestion);
      pushUnique({
        id: `chk-${projectId}-${req.id}`,
        title: req.title,
        description: needsClarNote
          ? `${req.description} Details still to confirm: ${openQuestion?.question}`
          : req.description,
        category: req.domainTag,
        status: "confirmed",
        relatedRequirementId: req.id,
        relatedRequirementTitle: req.title,
        supportingQuote: req.clarificationAnswer || req.supportingQuote,
        clarificationQuestionId: openQuestion?.id,
        requiresClarification: needsClarNote,
      });
    } else if (req.category === "unclear") {
      pushUnique({
        id: `chk-${projectId}-${req.id}`,
        title: req.title,
        description: hasClarAnswer
          ? `Confirmed via your clarification: ${req.clarificationAnswer || linkedClar?.answer}`
          : req.clarificationNote || req.description,
        category: req.domainTag,
        status: hasClarAnswer ? "confirmed" : "needs_confirmation",
        relatedRequirementId: req.id,
        relatedRequirementTitle: req.title,
        supportingQuote:
          req.clarificationAnswer || linkedClar?.answer || req.supportingQuote,
        clarificationQuestionId: linkedClar?.id,
        requiresClarification: !hasClarAnswer,
      });
    } else if (req.category === "missing") {
      if (hasClarAnswer) {
        pushUnique({
          id: `chk-${projectId}-${req.id}`,
          title: req.title,
          description: `Added from your clarification: ${req.clarificationAnswer || linkedClar?.answer}`,
          category: req.domainTag,
          status: "confirmed",
          relatedRequirementId: req.id,
          relatedRequirementTitle: req.title,
          supportingQuote: req.clarificationAnswer || linkedClar?.answer,
          clarificationQuestionId: linkedClar?.id,
          requiresClarification: false,
        });
      }
      // Unanswered missing information stays as a question/gap rather than inventing deliverables
    }
  }

  // Include explicit client-entered deliverables from intake step without inventing extras
  expectedDeliverables.forEach((rawLabel, idx) => {
    const label = rawLabel.trim();
    if (!label) return;
    pushUnique({
      id: `chk-${projectId}-exp-${idx + 1}`,
      title: label,
      description: "Listed in your expected deliverables.",
      category: "Client Deliverable",
      status: "confirmed",
      supportingQuote: label,
    });
  });

  // Add helpful, unconfirmed Suggested item for mobile-friendly design only if
  // the brief is specific enough to form deliverables and doesn't already cover mobile
  const lower = cleaned.toLowerCase();
  const mentionsMobile =
    /\b(mobile|phone|tablet|responsive|ios|android)\b/.test(lower) ||
    expectedDeliverables.some((d) => /\b(mobile|tablet|responsive)\b/i.test(d)) ||
    checklist.some((item) => /\b(mobile|tablet|responsive)\b/i.test(item.title));

  if (
    !isBriefTooVagueForConcreteDeliverables(cleaned) &&
    checklist.length > 0 &&
    !mentionsMobile
  ) {
    pushUnique({
      id: `chk-${projectId}-sug-mobile`,
      title: "Mobile-friendly experience",
      description:
        "Recommended if not already included — ensures visitors can browse and act comfortably on phones and tablets.",
      category: "Recommended",
      status: "suggested",
      requiresClarification: false,
    });
  }

  return checklist;
}

/**
 * Analyzes a client brief using plain, non-technical language and generates:
 * - Confirmed requirements (with strict verbatim quotes from `originalBrief`)
 * - Unclear / Missing requirements prioritized by business impact
 * - Actionable clarification questions written for non-technical clients
 * - A structured Deliverables Checklist distinguishing Confirmed vs Needs Confirmation vs Suggested
 */
export function runMockBriefAnalysis(
  projectId: string,
  originalBrief: string,
  deliverables: string[] = [],
  technicalConstraints: string[] = []
): BriefAnalysisOutput {
  const cleaned = originalBrief.trim();
  const spans = extractVerbatimSpans(cleaned);
  const lower = cleaned.toLowerCase();

  const requirements: BriefRequirement[] = [];
  const clarifications: ClarificationQuestion[] = [];

  const vagueBrief = isBriefTooVagueForConcreteDeliverables(cleaned);

  if (vagueBrief) {
    if (cleaned.length > 0) {
      requirements.push({
        id: `req-${projectId}-u-vague`,
        title: "What you want built needs a bit more detail",
        description:
          "Your request is still too brief to list specific deliverables with confidence.",
        category: "unclear",
        supportingQuote: cleaned,
        clarificationNote:
          "Sharing your main goal, key pages or features, and who will use it will help turn this into a clear deliverable list.",
        domainTag: "Main Goal",
      });
      clarifications.push({
        id: `clar-${projectId}-goal`,
        projectId,
        requirementId: `req-${projectId}-u-vague`,
        question: "What are you hoping visitors or customers can do here?",
        rationale:
          "Knowing the main goal helps specialists understand what actually needs to be built.",
        priority: "high",
        sourceCategory: "unclear",
        suggestedOptions: [
          "Showcase services and collect enquiries",
          "Let customers book or schedule online",
          "Sell products or manage client accounts",
        ],
      });
    }
  } else {
    // 1. Core product / website goal (Confirmed with verbatim quote)
    const coreQuote =
      findExactQuote(
        cleaned,
        spans,
        /\b(build|create|make|design|website|site|web\s*app|portal|platform|store|app)\b/i
      ) ||
      spans[0]?.text ||
      cleaned;

    const coreTitle = detectCoreSiteTitle(cleaned);
    requirements.push({
      id: `req-${projectId}-c-core`,
      title: coreTitle,
      description: "Main product or website requested in your brief.",
      category: "confirmed",
      supportingQuote: coreQuote,
      domainTag: "What You Want Built",
    });

    // 2. Clear & easy navigation
    const navQuote = findExactQuote(
      cleaned,
      spans,
      /\b(navigat|easy to use|user[- ]friendly|simple|intuitive|clean layout|clear)\b/i
    );
    if (navQuote && /\b(navigat|easy|intuitive|menu|user[- ]friendly)\b/i.test(cleaned)) {
      requirements.push({
        id: `req-${projectId}-c-nav`,
        title: "Easy-to-navigate website",
        description: "Clear structure and simple navigation so visitors find what they need quickly.",
        category: "confirmed",
        supportingQuote: navQuote,
        domainTag: "User Experience",
      });
    }

    // 3. Booking / scheduling / reservations
    const bookingQuote = findExactQuote(
      cleaned,
      spans,
      /\b(book|booking|bookings|reserve|reservation|appointment|schedule)\b/i
    );
    if (bookingQuote) {
      const reqId = `req-${projectId}-c-booking`;
      const bookingDetailsClear =
        /\b(enquiry|inquiry|form only|select dates|calendar|checkout|pay online)\b/i.test(lower);
      requirements.push({
        id: reqId,
        title: "Booking interface",
        description: bookingDetailsClear
          ? "Booking experience requested with clear visitor workflow details."
          : "Booking interface requested; the exact booking steps still need confirmation.",
        category: "confirmed",
        supportingQuote: bookingQuote,
        clarificationNote: bookingDetailsClear
          ? undefined
          : "Confirm whether visitors submit a quick enquiry or pick dates/packages and complete bookings online.",
        domainTag: "Core Feature",
      });

      if (!bookingDetailsClear) {
        clarifications.push({
          id: `clar-${projectId}-booking`,
          projectId,
          requirementId: reqId,
          question: "How should bookings work for your visitors?",
          rationale:
            "This decides whether the specialist builds a simple enquiry form or a full date and package booking flow.",
          priority: "high",
          sourceCategory: "unclear",
          suggestedOptions: [
            "Visitors submit a simple booking enquiry",
            "Visitors choose a package, pick dates, and book online",
            "Visitors pay a deposit or full amount during booking",
          ],
        });
      }
    }

    // 4. Waitlist / meetings queue
    const waitlistQuote = findExactQuote(
      cleaned,
      spans,
      /\b(waitlist|waiting list|meeting|meetings|consultation|queue|callback)\b/i
    );
    if (waitlistQuote) {
      const reqId = `req-${projectId}-c-waitlist`;
      const waitlistTitle = /\bwaitlist\b/i.test(lower)
        ? /\bmeeting\b/i.test(lower)
          ? "Meetings waitlist"
          : "Waitlist sign-up"
        : "Meeting scheduling";

      const purposeClear = /\b(for scheduling calls|to join upcoming trips|for product launch|consultation call)\b/i.test(
        lower
      );

      requirements.push({
        id: reqId,
        title: waitlistTitle,
        description:
          "Requested in your brief; clarifying what visitors join the waitlist for ensures it matches your workflow.",
        category: "confirmed",
        supportingQuote: waitlistQuote,
        clarificationNote: purposeClear
          ? undefined
          : "Clarify the exact purpose of the waitlist (for example, booking consultations or requesting a call back).",
        domainTag: "Core Feature",
      });

      if (!purposeClear) {
        clarifications.push({
          id: `clar-${projectId}-waitlist`,
          projectId,
          requirementId: reqId,
          question: `What is the ${waitlistTitle.toLowerCase()} for?`,
          rationale:
            "Knowing who joins the waitlist and what happens afterward avoids building the wrong sign-up flow.",
          priority: "high",
          sourceCategory: "unclear",
          suggestedOptions: [
            "Scheduling 1-on-1 consultations or calls",
            "Joining a waitlist for sold-out dates or packages",
            "Requesting a custom callback from your team",
          ],
        });
      }
    }

    // 5. Store / ecommerce / checkout
    const storeQuote = findExactQuote(
      cleaned,
      spans,
      /\b(shop|store|cart|checkout|catalog|catalogue|buy online|sell products)\b/i
    );
    if (storeQuote) {
      const reqId = `req-${projectId}-c-store`;
      requirements.push({
        id: reqId,
        title: "Online shopping & product catalog",
        description: "Product browsing and purchasing flow mentioned in your brief.",
        category: "confirmed",
        supportingQuote: storeQuote,
        domainTag: "Core Feature",
      });

      if (!/\b(stripe|paypal|payment|shipping|digital|physical)\b/i.test(lower)) {
        const missingStoreId = `req-${projectId}-m-store-flow`;
        requirements.push({
          id: missingStoreId,
          title: "Products, payments & delivery details",
          description: "Product count, payment options, and shipping/fulfillment aren't detailed yet.",
          category: "missing",
          clarificationNote:
            "Knowing roughly how many items you sell and how customers pay helps estimate scope accurately.",
          domainTag: "What We Still Need to Know",
        });
        clarifications.push({
          id: `clar-${projectId}-store`,
          projectId,
          requirementId: missingStoreId,
          question: "Roughly how many products will you sell, and do customers pay online?",
          rationale:
            "Helps plan product pages, payment setup, and order notifications.",
          priority: "high",
          sourceCategory: "missing",
          suggestedOptions: [
            "A few items (under 20) with card payments",
            "Larger catalog (20+ items) with categories & search",
            "Enquiry or invoice only (no online payment yet)",
          ],
        });
      }
    }

    // 6. 3D visuals / interactive effects (explicitly ambiguous when complexity isn't stated)
    const threeDQuote = findExactQuote(
      cleaned,
      spans,
      /\b(3d|three[- ]dimensional|webgl|immersive|interactive animation)\b/i
    );
    if (threeDQuote) {
      const depthClear = /\b(subtle|lightweight|background animation|3d model|product viewer|interactive globe)\b/i.test(
        lower
      );
      if (depthClear) {
        requirements.push({
          id: `req-${projectId}-c-3d`,
          title: "3D visual effects",
          description: "3D visual style and interaction depth specified in your brief.",
          category: "confirmed",
          supportingQuote: threeDQuote,
          domainTag: "Visual Experience",
        });
      } else {
        const reqId = `req-${projectId}-u-3d`;
        requirements.push({
          id: reqId,
          title: "3D visual elements & complexity",
          description:
            "You mentioned 3D, which can range from light motion accents to full interactive 3D scenes.",
          category: "unclear",
          supportingQuote: threeDQuote,
          clarificationNote:
            "Clarify whether you want subtle 3D animations, interactive 3D visuals, or bespoke 3D scenes—this strongly affects effort and cost.",
          aiSuggestion:
            "Consider starting with lightweight 3D motion accents on key hero sections for fast loading on all devices.",
          domainTag: "Visual Experience",
        });
        clarifications.push({
          id: `clar-${projectId}-3d`,
          projectId,
          requirementId: reqId,
          question: "What do you mean by a 3D website?",
          rationale:
            "Subtle 3D animations vs interactive 3D scenes take very different amounts of time and budget.",
          priority: "high",
          sourceCategory: "unclear",
          suggestedOptions: [
            "Subtle 3D animations and smooth depth effects",
            "Interactive 3D destinations or showcase sections",
            "Full custom 3D world / scenes",
          ],
        });
      }
    }

    // 7. Mobile & tablet support if explicitly mentioned
    const mobileQuote = findExactQuote(
      cleaned,
      spans,
      /\b(mobile|phone|tablet|responsive)\b/i
    );
    if (mobileQuote) {
      requirements.push({
        id: `req-${projectId}-c-mobile`,
        title: "Mobile and tablet support",
        description: "Smooth experience across phones, tablets, and desktop screens.",
        category: "confirmed",
        supportingQuote: mobileQuote,
        domainTag: "Device Support",
      });
    }

    // 8. Quality-based / ambiguous payment or signoff phrasing
    const qualityQuote = findExactQuote(
      cleaned,
      spans,
      /\b(as per quality|based on quality|depends on quality|quality of website|flexible budget)\b/i
    );
    if (qualityQuote) {
      const reqId = `req-${projectId}-u-quality`;
      requirements.push({
        id: reqId,
        title: "What finished quality & approval should look like",
        description:
          "You noted that payment depends on website quality, without defining how quality will be checked.",
        category: "unclear",
        supportingQuote: qualityQuote,
        clarificationNote:
          "Agreeing upfront on a few clear approval checks protects both you and the specialist at final approval.",
        domainTag: "Expectations",
      });
      clarifications.push({
        id: `clar-${projectId}-quality`,
        projectId,
        requirementId: reqId,
        question: "What matters most for you to feel confident approving the finished site?",
        rationale:
          "Setting clear expectations early makes final approval smooth with no surprises.",
        priority: "medium",
        sourceCategory: "unclear",
        suggestedOptions: [
          "Matches agreed look, smooth animations & fast loading",
          "Bookings & waitlist work cleanly on desktop and mobile",
          "Reviewing visual previews at each stage before moving on",
        ],
      });
    }

    // 9. Missing key business context: services / offerings (Priority 1-3)
    const businessMentioned = /\b(company|agency|business|brand|studio|startup|travel|clinic|salon|restaurant)\b/i.test(
      lower
    );
    const offeringsDetailed = /\b(packages|custom trips|corporate|services include|features include|we offer|pages for)\b/i.test(
      lower
    );
    if (businessMentioned && !offeringsDetailed && clarifications.length < 5) {
      const reqId = `req-${projectId}-m-offerings`;
      const isTravel = /\btravel\b/i.test(lower);
      requirements.push({
        id: reqId,
        title: isTravel
          ? "Travel services & packages to highlight"
          : "Services or offerings to highlight",
        description:
          "Your brief doesn't list the specific services, packages, or content sections visitors should see.",
        category: "missing",
        clarificationNote:
          "Knowing what you offer helps shape the homepage, service pages, and booking options.",
        domainTag: "What We Still Need to Know",
      });
      clarifications.push({
        id: `clar-${projectId}-offerings`,
        projectId,
        requirementId: reqId,
        question: isTravel
          ? "What kind of travel services does your company offer?"
          : "What main services or offerings should the website highlight?",
        rationale:
          "Helps structure clear pages and sections tailored to your customers.",
        priority: "medium",
        sourceCategory: "missing",
        suggestedOptions: isTravel
          ? [
              "Holiday packages and curated itineraries",
              "Custom / luxury trip planning",
              "Corporate travel and group bookings",
            ]
          : [
              "A shortlist of 3–5 core services",
              "Detailed packages with pricing tiers",
              "Case studies, portfolio & enquiry options",
            ],
      });
    }

    // 10. Visual style & references (Priority 4) — only if not already described
    const styleDescribed = /\b(minimal|luxury|luxurious|adventurous|modern|dark|light|playful|editorial|corporate|bold|clean aesthetic|reference site)\b/i.test(
      lower
    );
    if (!styleDescribed && clarifications.length < 5) {
      const reqId = `req-${projectId}-m-style`;
      requirements.push({
        id: reqId,
        title: "Visual style and inspiration",
        description: "Preferred look, mood, or reference websites are not mentioned yet.",
        category: "missing",
        clarificationNote:
          "Sharing the mood you want—or a site you admire—helps the specialist match your taste on the first preview.",
        domainTag: "Visual Style",
      });
      clarifications.push({
        id: `clar-${projectId}-style`,
        projectId,
        requirementId: reqId,
        question: "What kind of visual style do you have in mind?",
        rationale:
          "Aligning on visual tone early saves design revisions later.",
        priority: "medium",
        sourceCategory: "missing",
        suggestedOptions: [
          "Modern, clean, and minimal",
          "Warm, luxurious, and editorial",
          "Bold, energetic, and adventurous",
        ],
      });
    }

    // 11. Accounts / access question ONLY when accounts, portals, dashboards, or teams are actually relevant
    const impliesAccounts = /\b(portal|dashboard|admin|team|member|members|customer account|login|sign in|client area|multi[- ]user)\b/i.test(
      lower
    );
    const explainsAccounts = /\b(no login|without signing in|admin only|email and password|customer accounts)\b/i.test(
      lower
    );
    if (impliesAccounts && !explainsAccounts && clarifications.length < 6) {
      const reqId = `req-${projectId}-m-accounts`;
      requirements.push({
        id: reqId,
        title: "Customer accounts & team access",
        description:
          "Your brief mentions a portal or team workflow, so it helps to confirm who signs in and what they can do.",
        category: "missing",
        clarificationNote:
          "Clarify whether visitors need accounts or if only your team signs in to manage content and requests.",
        domainTag: "Accounts & Access",
      });
      clarifications.push({
        id: `clar-${projectId}-accounts`,
        projectId,
        requirementId: reqId,
        question:
          "Do customers need their own accounts, or can they browse and act without signing in?",
        rationale:
          "Avoids building unnecessary login screens if only your team needs to manage requests.",
        priority: "high",
        sourceCategory: "missing",
        suggestedOptions: [
          "Visitors don't need accounts—only our team signs in",
          "Customers create accounts to view their bookings or requests",
          "Both customers and team members have different access levels",
        ],
      });
    }

    // 12. Technical preferences only if the client explicitly provided technical constraints
    technicalConstraints.forEach((constraint, idx) => {
      const trimmed = constraint.trim();
      if (!trimmed) return;
      requirements.push({
        id: `req-${projectId}-c-tech-${idx + 1}`,
        title: `Client preference: ${trimmed}`,
        description: "Added from your project preferences.",
        category: "confirmed",
        supportingQuote: trimmed,
        domainTag: "Preferences",
      });
    });
  }

  // Ensure at least one grounded requirement if brief text exists
  if (requirements.length === 0 && cleaned.length > 0) {
    requirements.push({
      id: `req-${projectId}-c-1`,
      title: "Your project request",
      description: "Captured directly from your brief.",
      category: "confirmed",
      supportingQuote: cleaned,
      domainTag: "What You Want Built",
    });
  }

  // Prioritize clarifications cleanly: High -> Medium -> Low
  const priorityWeight = { high: 0, medium: 1, low: 2 };
  clarifications.sort(
    (a, b) => priorityWeight[a.priority] - priorityWeight[b.priority]
  );

  const deliverablesChecklist = deriveDeliverablesChecklist({
    projectId,
    originalBrief: cleaned,
    requirements,
    clarifications,
    expectedDeliverables: deliverables,
  });

  const clarityScore = calculateClarityScore(requirements, clarifications);

  return {
    requirements,
    clarifications,
    deliverablesChecklist,
    clarityScore,
    isMockedAi: true,
  };
}

/**
 * Re-analyzes an updated original brief while preserving matching client answers
 * on clarifications that remain relevant, updating requirements, questions, and
 * the Deliverables Checklist with zero stale leftovers.
 */
export function reanalyzeEditedProjectBrief(
  project: Project,
  newBriefText: string
): Pick<
  Project,
  | "originalBriefText"
  | "summary"
  | "requirements"
  | "clarifications"
  | "deliverablesChecklist"
  | "clarityScore"
  | "updatedAt"
> {
  const analysis = runMockBriefAnalysis(
    project.id,
    newBriefText,
    project.expectedDeliverables,
    project.technicalConstraints
  );

  // Preserve answers for matching clarification IDs or matching requirement IDs
  const prevAnswersById = new Map<string, ClarificationQuestion>();
  for (const prevC of project.clarifications) {
    if (prevC.answer?.trim()) {
      prevAnswersById.set(prevC.id, prevC);
      if (prevC.requirementId) {
        prevAnswersById.set(`req:${prevC.requirementId}`, prevC);
      }
    }
  }

  const mergedClarifications = analysis.clarifications.map((q) => {
    const match =
      prevAnswersById.get(q.id) ||
      (q.requirementId ? prevAnswersById.get(`req:${q.requirementId}`) : undefined);
    return match
      ? {
          ...q,
          answer: match.answer,
          answeredAt: match.answeredAt,
        }
      : q;
  });

  const mergedRequirements = analysis.requirements.map((req) => {
    const answered = mergedClarifications.find(
      (c) => c.requirementId === req.id && Boolean(c.answer?.trim())
    );
    if (!answered?.answer) return req;
    return {
      ...req,
      category: "confirmed" as const,
      supportingQuote: req.supportingQuote || answered.answer,
      clarificationAnswer: answered.answer,
      resolvedByClarificationId: answered.id,
      clarificationNote: undefined,
    };
  });

  const mergedChecklist = deriveDeliverablesChecklist({
    projectId: project.id,
    originalBrief: newBriefText,
    requirements: mergedRequirements,
    clarifications: mergedClarifications,
    expectedDeliverables: project.expectedDeliverables,
  });

  return {
    originalBriefText: newBriefText,
    summary:
      newBriefText.length > 150
        ? `${newBriefText.slice(0, 147)}...`
        : newBriefText,
    requirements: mergedRequirements,
    clarifications: mergedClarifications,
    deliverablesChecklist: mergedChecklist,
    clarityScore: calculateClarityScore(mergedRequirements, mergedClarifications),
    updatedAt: addDaysIso(0),
  };
}

/**
 * Applies a client's answer to a clarification question, updates the linked
 * requirement with verbatim traceability, and refreshes the Deliverables Checklist.
 */
export function applyClarificationAnswerToProject(
  project: Project,
  clarificationId: string,
  answer: string
): Pick<
  Project,
  | "clarifications"
  | "requirements"
  | "deliverablesChecklist"
  | "clarityScore"
  | "updatedAt"
> {
  const cleanAnswer = answer.trim();
  const targetClar = project.clarifications.find((c) => c.id === clarificationId);

  const updatedClarifications = project.clarifications.map((c) =>
    c.id === clarificationId
      ? { ...c, answer: cleanAnswer, answeredAt: new Date().toISOString() }
      : c
  );

  const updatedRequirements = project.requirements.map((req) => {
    if (
      !targetClar ||
      (req.id !== targetClar.requirementId && req.resolvedByClarificationId !== clarificationId)
    ) {
      return req;
    }

    return {
      ...req,
      category: "confirmed" as const,
      // Keep original verbatim quote intact if it already came from the brief;
      // otherwise ground confirmation directly in the client's exact clarification answer.
      supportingQuote: req.supportingQuote || cleanAnswer,
      clarificationAnswer: cleanAnswer,
      resolvedByClarificationId: clarificationId,
      clarificationNote: undefined,
    };
  });

  const updatedChecklist = deriveDeliverablesChecklist({
    projectId: project.id,
    originalBrief: project.originalBriefText,
    requirements: updatedRequirements,
    clarifications: updatedClarifications,
    expectedDeliverables: project.expectedDeliverables,
  });

  return {
    clarifications: updatedClarifications,
    requirements: updatedRequirements,
    deliverablesChecklist: updatedChecklist,
    clarityScore: calculateClarityScore(updatedRequirements, updatedClarifications),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Generates an AI interpretation suggestion for a newly placed client visual annotation.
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
      ? "Adjust visual contrast and border visibility for this element."
      : isInteraction
        ? "Add interactive hover or click behavior to the highlighted area."
        : `Apply requested update: "${trimmed.slice(0, 90)}${trimmed.length > 90 ? "..." : ""}"`,
    proposedAction: isContrastOrColor
      ? "Refine surface and border contrast so labels remain easy to read."
      : isInteraction
        ? "Connect the requested click or hover action and verify keyboard accessibility."
        : "Update layout and copy in the next preview version.",
    affectedComponent: isContrastOrColor
      ? "Visual Styling & Contrast"
      : isInteraction
        ? "Interactive Section"
        : "Page Section",
    impactLevel: isScopeRisk ? "High" : isInteraction ? "Medium" : "Low",
    isAiSuggestion: true,
    specialistReviewState: "pending_specialist",
  };
}
