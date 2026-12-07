"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  FolderKanban,
  MessageSquare,
  TrendingUp,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { FreelancerAppShell } from "@/components/freelancer/FreelancerAppShell";
import { ClientAppointmentProfileBox } from "@/components/freelancer/ClientAppointmentProfileBox";
import { FreelancerMilestoneCard } from "@/components/freelancer/FreelancerMilestoneCard";
import { AttachPreviewModal } from "@/components/freelancer/AttachPreviewModal";
import { LogProgressModal } from "@/components/freelancer/LogProgressModal";
import { ProgressFeedCard } from "@/components/projects/ProgressFeedCard";
import { MilestoneTimeline } from "@/components/milestones/MilestoneTimeline";
import { BriefRequirementCard } from "@/components/brief/BriefRequirementCard";
import { ProjectStatusBadge } from "@/components/shared/ProjectStatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";
import { computeProjectLiveProgress } from "@/lib/projectMetrics";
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
    respondToProjectAppointment,
  } = useUnifiedWorkspace();
  const { notify } = useMidnightToast();

  const [attachModalOpen, setAttachModalOpen] = useState(false);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [selectedMilestoneForPreview, setSelectedMilestoneForPreview] =
    useState<Milestone | null>(null);
  const [responseNote, setResponseNote] = useState("");
  const [decisionBusy, setDecisionBusy] = useState(false);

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
              <Link href="/freelancer/projects">Return to Projects</Link>
            </Button>
          }
        />
      </FreelancerAppShell>
    );
  }

  const confirmedReqs = project.requirements.filter((r) => r.category === "confirmed");
  const isPendingApproval =
    project.appointmentStatus === "pending_freelancer_approval";
  const isDeclined = project.appointmentStatus === "declined";
  const progressUpdates = project.progressUpdates || [];
  const liveProgress = computeProjectLiveProgress(project);

  const handleDecision = async (decision: "approved" | "declined") => {
    setDecisionBusy(true);
    try {
      await respondToProjectAppointment(project.id, decision, responseNote);
      notify({
        title:
          decision === "approved"
            ? `Approved "${project.title}"`
            : `Declined "${project.title}"`,
        description:
          decision === "approved"
            ? "Client notified! Milestones unlocked and progress tracking is active."
            : "Client has been notified.",
        variant: decision === "approved" ? "success" : "warning",
      });
    } finally {
      setDecisionBusy(false);
    }
  };

  return (
    <FreelancerAppShell
      title={project.title}
      subtitle={`Shared Delivery Workspace · Client: ${project.clientName || "Assigned Client"}`}
    >
      <div className="space-y-6">
        {/* Appointing Client Profile & Chat */}
        <ClientAppointmentProfileBox project={project} />

        {/* Pending Appointment Decision Card */}
        {isPendingApproval && (
          <Card className="border-[#FBBF24]/50 bg-gradient-to-br from-[#FBBF24]/[0.1] via-white/[0.04] to-transparent">
            <CardContent className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="warning">
                  <Clock className="h-3 w-3" />
                  <span>Client Appointment · Needs Your Approval</span>
                </Badge>
                <Badge variant="secondary">
                  Client: {project.clientName || "Client"}
                  {project.clientCompany ? ` (${project.clientCompany})` : ""}
                </Badge>
              </div>
              <p className="text-sm text-[#F4F6FC] leading-relaxed">
                {project.clientName || "This client"} needs{" "}
                <strong>{project.title}</strong> and appointed you as the lead
                freelancer. Review the confirmed brief, deliverables, and timeline below,
                then choose whether to approve or decline.
              </p>
              {project.appointmentNote && (
                <div className="rounded-xl border border-[#8B9CFF]/30 bg-[#8B9CFF]/[0.08] p-3.5 text-xs text-[#F4F6FC]">
                  <span className="font-semibold text-[#B4C0FF]">
                    Client Appointment Instructions:{" "}
                  </span>
                  {project.appointmentNote}
                </div>
              )}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <Input
                  value={responseNote}
                  onChange={(e) => setResponseNote(e.target.value)}
                  placeholder="Optional kickoff note or reason for declining..."
                  className="flex-1"
                />
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={decisionBusy}
                    onClick={() => void handleDecision("declined")}
                    className="border-[#FB7185]/45 text-[#FB7185] hover:bg-[#FB7185]/15"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Decline Project</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={decisionBusy}
                    onClick={() => void handleDecision("approved")}
                    className="bg-emerald-500 text-[#080D1A] hover:bg-emerald-400"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {decisionBusy ? "Submitting..." : "Approve & Accept Project"}
                    </span>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {isDeclined && (
          <Card className="border-[#FB7185]/40 bg-[#FB7185]/[0.07]">
            <CardContent className="p-4 text-xs text-[#FB7185]">
              You declined this project appointment
              {project.freelancerResponseNote
                ? `: "${project.freelancerResponseNote}"`
                : "."}
            </CardContent>
          </Card>
        )}

        {/* Header Card */}
        <Card className="border-[#8B9CFF]/25 bg-gradient-to-br from-[#8B9CFF]/[0.09] via-white/[0.04] to-transparent">
          <CardContent className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <ProjectStatusBadge status={project.status} />
                  <Badge variant="violet">{liveProgress}% Live Progress</Badge>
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

              {!isPendingApproval && !isDeclined && (
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <Button asChild variant="glass" size="sm">
                    <Link href={`/freelancer/messages?project=${project.id}`}>
                      <MessageSquare className="h-3.5 w-3.5 text-[#8B9CFF]" />
                      <span>Chat with Client</span>
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setProgressModalOpen(true)}
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>Log Progress &amp; Input</span>
                  </Button>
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
                  <Button asChild variant="glass" size="sm">
                    <Link href="/freelancer/reviews">
                      <Eye className="h-3.5 w-3.5" />
                      <span>Inspect Client Feedback</span>
                    </Link>
                  </Button>
                </div>
              )}
            </div>

            {project.milestones.length > 0 && (
              <MilestoneTimeline milestones={project.milestones} />
            )}
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue={isPendingApproval ? "brief" : "progress"}>
          <TabsList>
            <TabsTrigger value="progress">
              <TrendingUp className="mr-1.5 h-3.5 w-3.5" />
              Progress &amp; Inputs ({progressUpdates.length})
            </TabsTrigger>
            <TabsTrigger value="milestones">
              Milestones &amp; Deliverables ({project.milestones.length})
            </TabsTrigger>
            <TabsTrigger value="brief">
              Client Brief &amp; Requirements ({confirmedReqs.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="progress" className="space-y-4">
            {!isPendingApproval && !isDeclined && (
              <div className="flex justify-end">
                <Button type="button" size="sm" onClick={() => setProgressModalOpen(true)}>
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>+ Submit Progress Update &amp; Client Input</span>
                </Button>
              </div>
            )}
            <ProgressFeedCard
              updates={progressUpdates}
              overallProgress={liveProgress}
              title="Progress Updates & Inputs Shared with Client"
              emptyDescription={
                isPendingApproval
                  ? "Approve the project above to start logging progress updates and inputs for the client."
                  : "Submit your first progress update to update both your dashboard and the client's live progress graphs."
              }
            />
          </TabsContent>

          <TabsContent value="milestones" className="space-y-4">
            {project.milestones.length === 0 ? (
              <EmptyState
                icon={Clock}
                title="Milestones initialize upon project approval"
                description="Approve this project appointment above to unlock Phase 1 and Phase 2 deliverables."
              />
            ) : (
              project.milestones.map((ms, idx) => {
                const prevApproved =
                  idx === 0 || project.milestones[idx - 1].status === "Approved";
                const isLocked = !prevApproved && ms.status === "Not Started";
                const linkedPreview = screenshots.find(
                  (s) => s.id === ms.reviewScreenshotId
                );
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
              })
            )}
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
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#929DB3]">
                      Expected Deliverables
                    </p>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-[#F4F6FC]">
                      {project.expectedDeliverables.length === 0 ? (
                        <li className="text-xs text-[#929DB3]">
                          See brief text above for deliverable scope.
                        </li>
                      ) : (
                        project.expectedDeliverables.map((d, i) => (
                          <li key={i} className="flex items-center gap-2">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" />
                            <span>{d}</span>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#929DB3]">
                      Technical Constraints &amp; Preferences
                    </p>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-[#F4F6FC]">
                      {project.technicalConstraints.length === 0 ? (
                        <li className="text-xs text-[#929DB3]">
                          No special constraints listed.
                        </li>
                      ) : (
                        project.technicalConstraints.map((c, i) => (
                          <li key={i} className="flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#8B9CFF]" />
                            <span>{c}</span>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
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

      <LogProgressModal
        open={progressModalOpen}
        onOpenChange={setProgressModalOpen}
        project={project}
      />
    </FreelancerAppShell>
  );
}
