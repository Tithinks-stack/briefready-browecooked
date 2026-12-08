export const CHAT_PAYLOAD_PREFIX = "::br_chat::";

export interface ChatPollOption {
  id: string;
  label: string;
  votes: string[];
}

export interface ChatPollData {
  question: string;
  allowMultiple: boolean;
  options: ChatPollOption[];
  closed?: boolean;
}

export interface ChatReplyReference {
  messageId: string;
  senderName: string;
  excerpt: string;
}

export interface ChatMessagePayload {
  kind: "text" | "poll";
  text: string;
  poll?: ChatPollData;
  replyTo?: ChatReplyReference;
  reactions?: Record<string, string[]>;
  pinned?: boolean;
  pinnedBy?: string;
  linkUrl?: string;
  linkLabel?: string;
  category?: string;
}

export function encodeChatPayload(payload: ChatMessagePayload): string {
  const hasMetadata =
    payload.kind === "poll" ||
    Boolean(payload.replyTo) ||
    Boolean(payload.pinned) ||
    Boolean(payload.linkUrl) ||
    Boolean(payload.category) ||
    (payload.reactions && Object.keys(payload.reactions).length > 0);

  if (!hasMetadata) {
    return payload.text;
  }

  return `${CHAT_PAYLOAD_PREFIX}${JSON.stringify(payload)}`;
}

export function decodeChatPayload(rawContent: string): ChatMessagePayload {
  if (!rawContent || !rawContent.startsWith(CHAT_PAYLOAD_PREFIX)) {
    return {
      kind: "text",
      text: rawContent || "",
    };
  }

  try {
    const parsed = JSON.parse(
      rawContent.slice(CHAT_PAYLOAD_PREFIX.length)
    ) as Partial<ChatMessagePayload>;

    if (parsed.kind === "poll" && parsed.poll) {
      return {
        kind: "poll",
        text: typeof parsed.text === "string" ? parsed.text : parsed.poll.question,
        poll: {
          question: String(parsed.poll.question || "Poll"),
          allowMultiple: Boolean(parsed.poll.allowMultiple),
          closed: Boolean(parsed.poll.closed),
          options: Array.isArray(parsed.poll.options)
            ? parsed.poll.options.map((o, idx) => ({
                id: String(o.id || `opt-${idx + 1}`),
                label: String(o.label || `Option ${idx + 1}`),
                votes: Array.isArray(o.votes) ? o.votes.map(String) : [],
              }))
            : [],
        },
        replyTo: parsed.replyTo,
        reactions: parsed.reactions,
        pinned: Boolean(parsed.pinned),
        pinnedBy: parsed.pinnedBy,
        linkUrl: parsed.linkUrl,
        linkLabel: parsed.linkLabel,
        category: parsed.category,
      };
    }

    return {
      kind: "text",
      text: typeof parsed.text === "string" ? parsed.text : "",
      replyTo: parsed.replyTo,
      reactions: parsed.reactions,
      pinned: Boolean(parsed.pinned),
      pinnedBy: parsed.pinnedBy,
      linkUrl: parsed.linkUrl,
      linkLabel: parsed.linkLabel,
      category: parsed.category,
    };
  } catch {
    return {
      kind: "text",
      text: rawContent,
    };
  }
}

export function getMessagePreviewText(rawContent: string): string {
  const payload = decodeChatPayload(rawContent);
  if (payload.kind === "poll" && payload.poll) {
    return `📊 Poll: ${payload.poll.question}`;
  }
  return payload.text || (payload.linkLabel ? `🔗 ${payload.linkLabel}` : "Message");
}

export const QUICK_REACTION_EMOJIS = ["👍", "✅", "🔥", "👀", "💡"] as const;

export interface ProfessionalTemplate {
  id: string;
  label: string;
  category: string;
  text: string;
}

export const CLIENT_CHAT_TEMPLATES: ProfessionalTemplate[] = [
  {
    id: "client-kickoff",
    label: "Kickoff & Brief Alignment",
    category: "Kickoff",
    text: "Hi! I've reviewed your profile and shared the project brief. Let's align on the key deliverables, milestone cadence, and any open questions before Phase 1 begins.",
  },
  {
    id: "client-feedback",
    label: "Milestone Review Feedback",
    category: "Feedback",
    text: "Thanks for sharing the latest build! I've reviewed the milestone preview and would like to confirm a couple of refinements before sign-off.",
  },
  {
    id: "client-sync",
    label: "Schedule Alignment Call",
    category: "Schedule",
    text: "Could we schedule a quick 15-minute alignment sync this week to review progress and unblock any dependencies?",
  },
  {
    id: "client-approve",
    label: "Confirm Scope & Next Phase",
    category: "Approval",
    text: "Everything looks aligned with our brief requirements. Please proceed to the next milestone and keep us posted on the target delivery date.",
  },
];

export const FREELANCER_CHAT_TEMPLATES: ProfessionalTemplate[] = [
  {
    id: "dev-update",
    label: "Progress & Milestone Update",
    category: "Update",
    text: "Hi! Here is a quick status update on the current milestone: core implementation is complete and I'm preparing the preview build for your review.",
  },
  {
    id: "dev-clarify",
    label: "Request Brief Clarification",
    category: "Clarification",
    text: "Before finalizing this component, could you clarify your preference on the user flow and acceptance criteria so we stay 100% aligned with the brief?",
  },
  {
    id: "dev-preview",
    label: "Deliverable Ready for Review",
    category: "Review",
    text: "The latest deliverable preview is ready for your inspection. Please feel free to leave visual annotations or let me know if you'd like any adjustments.",
  },
  {
    id: "dev-plan",
    label: "Propose Implementation Plan",
    category: "Proposal",
    text: "I've mapped out the architecture and sprint breakdown for this project. Let me know if the proposed milestone sequence works for your timeline.",
  },
];

export interface PollPreset {
  id: string;
  label: string;
  question: string;
  options: string[];
  allowMultiple?: boolean;
}

export const PROFESSIONAL_POLL_PRESETS: PollPreset[] = [
  {
    id: "poll-sync",
    label: "Weekly Sync Slot",
    question: "Which slot works best for our milestone review sync?",
    options: [
      "Tue 10:00 AM (Morning)",
      "Wed 3:00 PM (Afternoon)",
      "Fri 11:00 AM (End-of-week)",
    ],
    allowMultiple: true,
  },
  {
    id: "poll-priority",
    label: "Next Sprint Priority",
    question: "Which deliverable should we prioritize first in the next milestone?",
    options: [
      "Core UI & Design Polish",
      "Backend API & Data Flow",
      "Export / Performance Optimization",
    ],
    allowMultiple: false,
  },
  {
    id: "poll-signoff",
    label: "Direction Sign-off",
    question: "How would you like to proceed with the current preview?",
    options: [
      "Approve as-is & move to next phase",
      "Minor UI tweaks then approve",
      "Schedule quick walkthrough first",
    ],
    allowMultiple: false,
  },
];
