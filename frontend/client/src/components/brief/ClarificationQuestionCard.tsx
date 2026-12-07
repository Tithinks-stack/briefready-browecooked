"use client";

import React, { useState } from "react";
import { CheckCircle2, CircleHelp, Edit3, Send } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ClarificationQuestion } from "@/types";
import { formatRelativeDate } from "@/lib/utils";

interface ClarificationQuestionCardProps {
  item: ClarificationQuestion;
  onSaveAnswer: (clarificationId: string, answer: string) => void;
}

export function ClarificationQuestionCard({
  item,
  onSaveAnswer,
}: ClarificationQuestionCardProps) {
  const [editing, setEditing] = useState(!item.answer);
  const [draft, setDraft] = useState(item.answer || "");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSaveAnswer(item.id, draft.trim());
    setEditing(false);
  };

  const priorityBadge =
    item.priority === "high" ? (
      <Badge variant="destructive">High Priority</Badge>
    ) : item.priority === "medium" ? (
      <Badge variant="warning">Medium Priority</Badge>
    ) : (
      <Badge variant="secondary">Low Priority</Badge>
    );

  return (
    <Card>
      <CardContent className="p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {priorityBadge}
              <Badge variant="violet">
                {item.sourceCategory === "unclear" ? "Needs Clarification" : "Missing Detail"}
              </Badge>
              {item.answer && (
                <Badge variant="success">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Answered</span>
                </Badge>
              )}
            </div>
            <h4 className="text-sm sm:text-base font-semibold text-[#F4F6FC] flex items-start gap-2">
              <CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-[#8B9CFF]" />
              <span>{item.question}</span>
            </h4>
            <p className="text-xs text-[#929DB3] pl-6">{item.rationale}</p>
          </div>
        </div>

        {!editing && item.answer ? (
          <div className="rounded-xl border border-[#34D399]/25 bg-[#34D399]/[0.06] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#34D399]">
                Client Clarification Recorded
              </span>
              <div className="flex items-center gap-2">
                {item.answeredAt && (
                  <span className="text-[11px] text-[#929DB3]">
                    {formatRelativeDate(item.answeredAt)}
                  </span>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditing(true)}
                  className="h-7 px-2 text-xs"
                >
                  <Edit3 className="h-3 w-3" />
                  <span>Edit</span>
                </Button>
              </div>
            </div>
            <p className="text-sm text-[#F4F6FC] leading-relaxed">{item.answer}</p>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-3">
            {item.suggestedOptions && item.suggestedOptions.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {item.suggestedOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDraft(opt)}
                    className="rounded-full border border-white/[0.12] bg-white/[0.04] px-3 py-1 text-xs text-[#929DB3] transition-colors hover:border-[#8B9CFF]/50 hover:text-[#F4F6FC]"
                  >
                    + {opt}
                  </button>
                ))}
              </div>
            )}

            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write your clarification for the specialist..."
              rows={3}
            />

            <div className="flex items-center justify-end gap-2">
              {item.answer && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDraft(item.answer || "");
                    setEditing(false);
                  }}
                >
                  Cancel
                </Button>
              )}
              <Button type="submit" size="sm" disabled={!draft.trim()}>
                <Send className="h-3.5 w-3.5" />
                <span>Save Clarification</span>
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
