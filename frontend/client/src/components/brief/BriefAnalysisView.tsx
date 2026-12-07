"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CircleHelp,
  Edit3,
  FileText,
  Sparkles,
  Users,
} from "lucide-react";
import { ClientAppShell } from "@/components/layout/ClientAppShell";
import { BriefClarityIndicator } from "@/components/brief/BriefClarityIndicator";
import { BriefRequirementCard } from "@/components/brief/BriefRequirementCard";
import { DeliverablesChecklistSection } from "@/components/brief/DeliverablesChecklistSection";
import { EmptyState } from "@/components/shared/EmptyState";
import { deriveDeliverablesChecklist } from "@/services/briefAnalysisService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useClientStore } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";

export function BriefAnalysisView({ projectId }: { projectId?: string }) {
  const { projects, updateProjectBriefText } = useClientStore();
  const { notify } = useMidnightToast();

  const [selectedId, setSelectedId] = useState<string>(
    projectId || projects[0]?.id || ""
  );
  const project = projects.find((p) => p.id === (projectId || selectedId)) || projects[0];

  const [editingBrief, setEditingBrief] = useState(false);
  const [briefDraft, setBriefDraft] = useState(project?.originalBriefText || "");

  if (!project) {
    return (
      <ClientAppShell
        title="AI Brief Analysis"
        subtitle="Extract confirmed, unclear, and missing requirements from your project briefs"
      >
        <EmptyState
          icon={FileText}
          title="No project briefs yet"
          description="Create a guided project brief first to analyze requirements and clarify missing details."
          action={
            <Button asChild>
              <Link href="/projects/new">Create Project Brief</Link>
            </Button>
          }
        />
      </ClientAppShell>
    );
  }

  const confirmed = project.requirements.filter((r) => r.category === "confirmed");
  const unclear = project.requirements.filter((r) => r.category === "unclear");
  const missing = project.requirements.filter((r) => r.category === "missing");
  const openQuestionsCount = project.clarifications.filter((c) => !c.answer?.trim()).length;
  const checklistItems =
    project.deliverablesChecklist ||
    deriveDeliverablesChecklist({
      projectId: project.id,
      originalBrief: project.originalBriefText,
      requirements: project.requirements,
      clarifications: project.clarifications,
      expectedDeliverables: project.expectedDeliverables,
    });

  const handleProjectSwitch = (id: string) => {
    setSelectedId(id);
    const next = projects.find((p) => p.id === id);
    if (next) {
      setBriefDraft(next.originalBriefText);
      setEditingBrief(false);
    }
  };

  const handleSaveBrief = () => {
    if (briefDraft.trim().length < 20) return;
    updateProjectBriefText(project.id, briefDraft.trim());
    setEditingBrief(false);
    notify({
      title: "Original brief updated",
      description: "Updated requirements, clarification questions, and deliverables checklist.",
      variant: "success",
    });
  };

  return (
    <ClientAppShell
      title="Project Brief Summary"
      subtitle={`What's clear, what needs confirming, and expected deliverables · ${project.title}`}
    >
      <div className="space-y-6">
        {/* Top Project Context & Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {!projectId ? (
            <div className="w-full lg:max-w-sm">
              <Select value={project.id} onValueChange={handleProjectSwitch}>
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
              <span>Project:</span>
              <Link
                href={`/projects/${project.id}`}
                className="font-semibold text-[#F4F6FC] hover:text-[#8B9CFF]"
              >
                {project.title}
              </Link>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="glass" size="sm">
              <Link href={`/projects/${project.id}/clarifications`}>
                <CircleHelp className="h-4 w-4 text-[#FBBF24]" />
                <span>
                  {openQuestionsCount > 0
                    ? `Answer Questions (${openQuestionsCount} Open)`
                    : `Clarification Q&A (${project.clarifications.length})`}
                </span>
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href={`/projects/${project.id}/matching`}>
                <Users className="h-4 w-4" />
                <span>View Matched Specialists</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>

        <BriefClarityIndicator
          clarityScore={project.clarityScore}
          requirements={project.requirements}
          clarifications={project.clarifications}
        />

        {/* Original Client Request (Editable) */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Original Client Brief</CardTitle>
              <p className="text-xs text-[#929DB3] mt-0.5">
                Your exact words stay untouched as the source of truth. Editing updates the checklist and questions automatically.
              </p>
            </div>
            {!editingBrief && (
              <Button
                variant="glass"
                size="sm"
                onClick={() => {
                  setBriefDraft(project.originalBriefText);
                  setEditingBrief(true);
                }}
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit Brief</span>
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {editingBrief ? (
              <div className="space-y-3">
                <Textarea
                  value={briefDraft}
                  onChange={(e) => setBriefDraft(e.target.value)}
                  rows={5}
                />
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingBrief(false)}
                  >
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleSaveBrief}>
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Save &amp; Re-analyze</span>
                  </Button>
                </div>
              </div>
            ) : (
              <blockquote className="rounded-xl border border-white/[0.08] bg-[#0D1425]/70 p-4 text-sm text-[#F4F6FC] leading-relaxed">
                {project.originalBriefText}
              </blockquote>
            )}
          </CardContent>
        </Card>

        {/* Deliverables Checklist */}
        <DeliverablesChecklistSection
          projectId={project.id}
          items={checklistItems}
          clarificationsHref={`/projects/${project.id}/clarifications`}
        />

        {/* Categorized Requirements Tabs */}
        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">
              All Extracted ({project.requirements.length})
            </TabsTrigger>
            <TabsTrigger value="confirmed">
              Confirmed ({confirmed.length})
            </TabsTrigger>
            <TabsTrigger value="unclear">
              Unclear ({unclear.length})
            </TabsTrigger>
            <TabsTrigger value="missing">
              Missing ({missing.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-3">
            {project.requirements.map((req) => (
              <BriefRequirementCard
                key={req.id}
                requirement={req}
                actionSlot={
                  req.category !== "confirmed" && (
                    <Button asChild variant="glass" size="sm">
                      <Link href={`/projects/${project.id}/clarifications`}>
                        <CircleHelp className="h-3.5 w-3.5 text-[#8B9CFF]" />
                        <span>Clarify in Q&amp;A</span>
                      </Link>
                    </Button>
                  )
                }
              />
            ))}
          </TabsContent>

          <TabsContent value="confirmed" className="space-y-3">
            {confirmed.map((req) => (
              <BriefRequirementCard key={req.id} requirement={req} />
            ))}
          </TabsContent>

          <TabsContent value="unclear" className="space-y-3">
            {unclear.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-sm text-[#929DB3] flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
                  <span>No unclear items detected in this brief.</span>
                </CardContent>
              </Card>
            ) : (
              unclear.map((req) => (
                <BriefRequirementCard
                  key={req.id}
                  requirement={req}
                  actionSlot={
                    <Button asChild variant="glass" size="sm">
                      <Link href={`/projects/${project.id}/clarifications`}>
                        <span>Answer Clarification</span>
                      </Link>
                    </Button>
                  }
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="missing" className="space-y-3">
            {missing.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-sm text-[#929DB3] flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
                  <span>No missing specifications flagged.</span>
                </CardContent>
              </Card>
            ) : (
              missing.map((req) => (
                <BriefRequirementCard
                  key={req.id}
                  requirement={req}
                  actionSlot={
                    <Button asChild variant="glass" size="sm">
                      <Link href={`/projects/${project.id}/clarifications`}>
                        <span>Provide Missing Detail</span>
                      </Link>
                    </Button>
                  }
                />
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </ClientAppShell>
  );
}
