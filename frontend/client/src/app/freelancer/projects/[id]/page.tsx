"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  Eye,
  FileText,
  FolderKanban,
  UploadCloud,
} from "lucide-react";
import { FreelancerAppShell } from "@/components/freelancer/FreelancerAppShell";
import { FreelancerMilestoneCard } from "@/components/freelancer/FreelancerMilestoneCard";
import { AttachPreviewModal } from "@/components/freelancer/AttachPreviewModal";
import { MilestoneTimeline } from "@/components/milestones/MilestoneTimeline";
import { BriefRequirementCard } from "@/components/brief/BriefRequirementCard";
import { ProjectStatusBadge } from "@/components/shared/ProjectStatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";
import { formatShortDate } from "@/lib/utils";
import { Milestone } from "@/types";

export default function FreelancerProjectWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const {
    projects,
    screenshots,
    annotations,
    toggleDeliverable,
    updateMilestoneStatus,
  } = useUnifiedWorkspace();
  const { notify } = useMidnightToast();

  const [attachModalOpen, setAttachModalOpen] = useState(false);
  const [selectedMilestoneForPreview, setSelectedMilestoneForPreview] =
    useState<Milestone | null>(null);

  const project = projects.find((p) => p.id === id);

  if (!project) {
    return (
      <FreelancerAppShell title="Project Not Found">
        <EmptyState
          icon={FolderKanban}
          title="Project workspace not found"
          description="The requested project ID could not be found in the shared workspace."
          action={
            <Button asChild>
              <Link href="/freelancer/projects">Return to Active Projects</Link>
            </Button>
          }
        />
      </FreelancerAppShell>
    );
  }

  const confirmedReqs = project.requirements.filter((r) => r.category === "confirmed");

  return (
    <FreelancerAppShell
      title={project.title}
      subtitle={`Shared Delivery Workspace · Client: ${project.clientName || "Assigned Client"}`}
    >
      <div className="space-y-6">
        {/* Header Card */}
        <Card className="border-[#8B9CFF]/25 bg-gradient-to-br from-[#8B9CFF]/[0.09] via-white/[0.04] to-transparent">
          <CardContent className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <ProjectStatusBadge status={project.status} />
                  <Badge variant="secondary">
                    <CalendarDays className="h-3 w-3" />
                    <span>
                      {formatShortDate(project.targetStartDate)} →{" "}
                      {formatShortDate(project.targetEndDate)}
                    </span>
                  </Badge>
                </div>
                <p className="text-sm text-[#929DB3] max-w-3xl leading-relaxed">
                  {project.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Button
                  type="button"
                  variant="glass"
                  size="sm"
                  onClick={() => {
                    setSelectedMilestoneForPreview(null);
                    setAttachModalOpen(true);
                  }}
                >
                  <UploadCloud className="h-3.5 w-3.5 text-[#A78BFA]" />
                  <span>Submit Preview</span>
                </Button>
                <Button asChild size="sm">
                  <Link href="/freelancer/reviews">
                    <Eye className="h-3.5 w-3.5" />
                    <span>Inspect Client Feedback</span>
                  </Link>
                </Button>
              </div>
            </div>

            <MilestoneTimeline milestones={project.milestones} />
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="milestones">
          <TabsList>
            <TabsTrigger value="milestones">
              Milestones &amp; Deliverables ({project.milestones.length})
            </TabsTrigger>
            <TabsTrigger value="brief">
              Confirmed Client Brief ({confirmedReqs.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="milestones" className="space-y-4">
            {project.milestones.map((ms, idx) => {
              const prevApproved =
                idx === 0 || project.milestones[idx - 1].status === "Approved";
              const isLocked = !prevApproved && ms.status === "Not Started";
              const linkedPreview = screenshots.find((s) => s.id === ms.reviewScreenshotId);
              const openCount = annotations.filter(
                (a) => a.milestoneId === ms.id && a.status !== "Resolved"
              ).length;

              return (
                <FreelancerMilestoneCard
                  key={ms.id}
                  milestone={ms}
                  isPhaseLocked={isLocked}
                  previewVersion={linkedPreview?.version}
                  openAnnotationCount={openCount}
                  onToggleDeliverable={(delId) =>
                    toggleDeliverable(project.id, ms.id, delId)
                  }
                  onStartWork={() => {
                    updateMilestoneStatus(project.id, ms.id, "In Progress");
                    notify({
                      title: `${ms.phaseTitle} started`,
                      description: "Milestone moved to In Progress.",
                      variant: "success",
                    });
                  }}
                  onMarkReadyForReview={() => {
                    updateMilestoneStatus(project.id, ms.id, "In Review");
                    notify({
                      title: "Marked Ready for Client Review",
                      description: `${ms.title} is now In Review for the Client.`,
                      variant: "success",
                    });
                  }}
                  onOpenAttachPreview={() => {
                    setSelectedMilestoneForPreview(ms);
                    setAttachModalOpen(true);
                  }}
                />
              );
            })}
          </TabsContent>

          <TabsContent value="brief" className="space-y-5">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#8B9CFF]" />
                  <span>Confirmed Scope &amp; Deliverables</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="rounded-xl border border-white/[0.08] bg-[#0D1425]/70 p-4 text-sm text-[#F4F6FC] leading-relaxed">
                  {project.originalBriefText}
                </p>
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#929DB3]">
                    Expected Deliverables
                  </p>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-[#F4F6FC]">
                    {project.expectedDeliverables.map((d, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-3">
              {confirmedReqs.map((req) => (
                <BriefRequirementCard key={req.id} requirement={req} />
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <AttachPreviewModal
        open={attachModalOpen}
        onOpenChange={setAttachModalOpen}
        project={project}
        initialMilestone={selectedMilestoneForPreview}
      />
    </FreelancerAppShell>
  );
}
