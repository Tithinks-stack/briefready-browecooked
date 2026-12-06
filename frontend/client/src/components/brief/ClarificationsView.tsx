"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, CircleHelp, FileText, Sparkles } from "lucide-react";
import { ClientAppShell } from "@/components/layout/ClientAppShell";
import { ClarificationQuestionCard } from "@/components/brief/ClarificationQuestionCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useClientStore } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";

export function ClarificationsView({ projectId }: { projectId?: string }) {
  const { projects, answerClarification } = useClientStore();
  const { notify } = useMidnightToast();

  const [selectedId, setSelectedId] = useState(projectId || projects[0]?.id || "");
  const [filter, setFilter] = useState<"all" | "unanswered" | "answered">("all");

  const project = projects.find((p) => p.id === (projectId || selectedId)) || projects[0];
  if (!project) {
    return (
      <ClientAppShell
        title="Clarification Questions"
        subtitle="Resolve unclear & missing brief items across your projects"
      >
        <EmptyState
          icon={CircleHelp}
          title="No clarifications pending"
          description="Create a project brief first so BriefReady can surface any ambiguous or missing items."
          action={
            <Button asChild>
              <Link href="/projects/new">Create Project Brief</Link>
            </Button>
          }
        />
      </ClientAppShell>
    );
  }

  const priorityOrder = { high: 0, medium: 1, low: 2 };
  const sortedQuestions = [...project.clarifications].sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
  );

  const filteredQuestions = sortedQuestions.filter((q) => {
    if (filter === "unanswered") return !q.answer;
    if (filter === "answered") return Boolean(q.answer);
    return true;
  });

  const answeredList = sortedQuestions.filter((q) => Boolean(q.answer));

  const handleSave = (clarId: string, answer: string) => {
    answerClarification(project.id, clarId, answer);
    notify({
      title: "Clarification saved",
      description: "Your updated brief summary has been refreshed.",
      variant: "success",
    });
  };

  return (
    <ClientAppShell
      title="Clarification Questions"
      subtitle={`Resolve unclear & missing brief items · ${project.title}`}
    >
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {!projectId ? (
            <div className="w-full lg:max-w-sm">
              <Select value={project.id} onValueChange={setSelectedId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-[#929DB3]">
              <FileText className="h-4 w-4 text-[#8B9CFF]" />
              <Link
                href={`/projects/${project.id}/brief`}
                className="font-semibold text-[#F4F6FC] hover:text-[#8B9CFF]"
              >
                {project.title} · Back to AI Brief Analysis
              </Link>
            </div>
          )}

          <Button asChild size="sm">
            <Link href={`/projects/${project.id}/matching`}>
              <span>Proceed to Specialist Shortlist</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
          {/* Questions Column */}
          <div className="space-y-4">
            <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
              <TabsList>
                <TabsTrigger value="all">
                  All ({sortedQuestions.length})
                </TabsTrigger>
                <TabsTrigger value="unanswered">
                  Unanswered ({sortedQuestions.filter((q) => !q.answer).length})
                </TabsTrigger>
                <TabsTrigger value="answered">
                  Answered ({answeredList.length})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {filteredQuestions.length === 0 ? (
              <EmptyState
                icon={CircleHelp}
                title="No questions in this view"
                description={
                  sortedQuestions.length === 0
                    ? "This brief had no open clarification items."
                    : "All clarification questions in this filter have been resolved."
                }
              />
            ) : (
              <div className="space-y-4">
                {filteredQuestions.map((q) => (
                  <ClarificationQuestionCard
                    key={q.id}
                    item={q}
                    onSaveAnswer={handleSave}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Live Updated Brief Preview */}
          <div className="space-y-4">
            <Card className="sticky top-24 border-[#8B9CFF]/25">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#8B9CFF]" />
                    <span>Updated Brief Snapshot</span>
                  </CardTitle>
                  <Badge variant="success">{project.clarityScore}% Clarity</Badge>
                </div>
                <p className="text-xs text-[#929DB3]">
                  Combines your original verbatim brief with your confirmed clarification answers.
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-xl border border-white/[0.08] bg-[#0D1425]/70 p-3.5 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#929DB3]">
                    Original Client Request
                  </p>
                  <p className="text-xs text-[#F4F6FC]/90 leading-relaxed">
                    {project.originalBriefText}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#34D399]">
                    Confirmed Clarifications ({answeredList.length})
                  </p>
                  {answeredList.length === 0 ? (
                    <p className="text-xs text-[#929DB3]">
                      Answer questions on the left to append verified decisions here.
                    </p>
                  ) : (
                    answeredList.map((a) => (
                      <div
                        key={a.id}
                        className="rounded-xl border border-[#34D399]/25 bg-[#34D399]/[0.06] p-3 text-xs space-y-1"
                      >
                        <p className="font-medium text-[#B4C0FF] flex items-start gap-1.5">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#34D399]" />
                          <span>{a.question}</span>
                        </p>
                        <p className="text-[#F4F6FC] pl-5">{a.answer}</p>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </ClientAppShell>
  );
}
