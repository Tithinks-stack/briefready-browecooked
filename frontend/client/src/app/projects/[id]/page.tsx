"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleHelp,
  Clock,
  Eye,
  FileText,
  FolderKanban,
  MessageSquare,
  Paperclip,
  Send,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import { ClientAppShell } from "@/components/layout/ClientAppShell";
import { ProjectStatusBadge } from "@/components/shared/ProjectStatusBadge";
import { BriefRequirementCard } from "@/components/brief/BriefRequirementCard";
import { DeliverablesChecklistSection } from "@/components/brief/DeliverablesChecklistSection";
import { MilestoneCard } from "@/components/milestones/MilestoneCard";
import { MilestoneTimeline } from "@/components/milestones/MilestoneTimeline";
import { TeamMemberCard } from "@/components/projects/TeamMemberCard";
import { ScopeChangeAlertCard } from "@/components/projects/ScopeChangeAlertCard";
import { ProgressFeedCard } from "@/components/projects/ProgressFeedCard";
import { MessageBubble } from "@/components/shared/MessageBubble";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useClientStore } from "@/hooks/useClientStore";
import { deriveDeliverablesChecklist } from "@/services/briefAnalysisService";
import { computeProjectLiveProgress } from "@/lib/projectMetrics";
import { useMidnightToast } from "@/components/ui/toast";
import { formatRelativeDate, formatShortDate } from "@/lib/utils";

export default function ProjectWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const {
    projects,
    freelancers,
    conversations,
    activityFeed,
    toggleDeliverable,
    updateMilestoneStatus,
    respondToScopeChange,
    sendMessage,
  } = useClientStore();
  const { notify } = useMidnightToast();

  const [quickMessage, setQuickMessage] = useState("");

  const project = projects.find((p) => p.id === id);

  if (!project) {
    return (
      <ClientAppShell title="Project Not Found">
        <EmptyState
          icon={FolderKanban}
          title="Project workspace not found"
          description="The requested project ID does not exist in your client workspace."
          action={
            <Button asChild>
              <Link href="/client/projects">Return to Projects</Link>
            </Button>
          }
        />
      </ClientAppShell>
    );
  }

  const confirmedReqs = project.requirements.filter(
    (r) => r.category === "confirmed"
  );
  const pendingScopeCount = project.scopeChangeRequests.filter(
    (r) => r.status === "pending"
  ).length;
  const projectConversation = conversations.find((c) => c.projectId === project.id);
  const projectActivity = activityFeed.filter((a) => a.projectId === project.id);
  const appointedFreelancer = project.selectedFreelancerId
    ? freelancers.find((f) => f.id === project.selectedFreelancerId)
    : undefined;
  const appointedName =
    appointedFreelancer?.name || project.teamRoster[0]?.name || "Selected Freelancer";
  const progressUpdates = project.progressUpdates || [];
  const liveProgress = computeProjectLiveProgress(project);

  const handleQuickSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectConversation || !quickMessage.trim()) return;
    sendMessage(projectConversation.id, quickMessage.trim());
    setQuickMessage("");
    notify({
      title: "Message sent",
      description: `Delivered to ${projectConversation.participantName}.`,
      variant: "success",
    });
  };

  return (
    <ClientAppShell
      title={project.title}
      subtitle={`${project.category} · ${project.cadence}`}
    >
      <div className="space-y-6">
        {/* Workspace Header */}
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
                  {pendingScopeCount > 0 && (
                    <Badge variant="warning">
                      <ShieldAlert className="h-3 w-3" />
                      <span>{pendingScopeCount} Scope Change Pending</span>
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-[#929DB3] max-w-3xl leading-relaxed">
                  {project.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Button asChild variant="glass" size="sm">
                  <Link href={`/projects/${project.id}/brief`}>
                    <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
                    <span>AI Brief Analysis</span>
                  </Link>
                </Button>
                <Button asChild variant="glass" size="sm">
                  <Link href={`/projects/${project.id}/clarifications`}>
                    <CircleHelp className="h-3.5 w-3.5 text-[#8B9CFF]" />
                    <span>Clarifications</span>
                  </Link>
                </Button>
                <Button asChild size="sm">
                  <Link href={`/client/projects/${project.id}/review`}>
                    <Eye className="h-3.5 w-3.5" />
                    <span>Visual Review</span>
                  </Link>
                </Button>
              </div>
            </div>

            <MilestoneTimeline milestones={project.milestones} />
          </CardContent>
        </Card>

        {/* Freelancer Appointment & Live Approval Banner */}
        {project.selectedFreelancerId && (
          <Card
            className={
              project.appointmentStatus === "approved"
                ? "border-[#34D399]/40 bg-[#34D399]/[0.07]"
                : project.appointmentStatus === "declined"
                  ? "border-[#FB7185]/40 bg-[#FB7185]/[0.07]"
                  : "border-[#FBBF24]/40 bg-[#FBBF24]/[0.07]"
            }
          >
            <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5">
              <div className="flex items-start gap-3">
                {project.appointmentStatus === "approved" ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#34D399]" />
                ) : project.appointmentStatus === "declined" ? (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#FB7185]" />
                ) : (
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#FBBF24]" />
                )}
                <div className="space-y-1 text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#F4F6FC]">
                      {project.appointmentStatus === "approved"
                        ? `${appointedName} has approved this project`
                        : project.appointmentStatus === "declined"
                          ? `${appointedName} declined this project appointment`
                          : `Appointed ${appointedName} · Awaiting Freelancer Approval`}
                    </span>
                    <Badge
                      variant={
                        project.appointmentStatus === "approved"
                          ? "success"
                          : project.appointmentStatus === "declined"
                            ? "destructive"
                            : "warning"
                      }
                    >
                      {project.appointmentStatus === "approved"
                        ? `${liveProgress}% Live Progress`
                        : project.appointmentStatus === "declined"
                          ? "Declined"
                          : "Pending Freelancer Approval"}
                    </Badge>
                  </div>
                  {project.appointmentNote && (
                    <p className="text-xs text-[#929DB3]">
                      Your instructions: &ldquo;{project.appointmentNote}&rdquo;
                    </p>
                  )}
                  {project.freelancerResponseNote && (
                    <p className="text-xs text-[#F4F6FC]/90">
                      Freelancer response: &ldquo;{project.freelancerResponseNote}&rdquo;
                    </p>
                  )}
                </div>
              </div>

              <Button asChild size="sm" variant="glass" className="shrink-0">
                <Link href={`/projects/${project.id}/matching`}>
                  <Users className="h-3.5 w-3.5" />
                  <span>Specialist Shortlist</span>
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Workspace Tabs */}
        <Tabs defaultValue={project.appointmentStatus === "approved" ? "progress" : "milestones"}>
          <TabsList>
            <TabsTrigger value="progress">
              <TrendingUp className="mr-1.5 h-3.5 w-3.5" />
              Progress &amp; Inputs ({progressUpdates.length})
            </TabsTrigger>
            <TabsTrigger value="milestones">
              Phases &amp; Milestones ({project.milestones.length})
            </TabsTrigger>
            <TabsTrigger value="brief">
              Confirmed Brief ({confirmedReqs.length})
            </TabsTrigger>
            <TabsTrigger value="team">
              Specialist Team ({project.teamRoster.length})
            </TabsTrigger>
            <TabsTrigger value="scope">
              Scope Protection ({project.scopeChangeRequests.length})
            </TabsTrigger>
            <TabsTrigger value="messages">
              Messages &amp; Activity
            </TabsTrigger>
          </TabsList>

          {/* Freelancer Progress & Inputs Tab */}
          <TabsContent value="progress" className="space-y-4">
            <ProgressFeedCard
              updates={progressUpdates}
              overallProgress={liveProgress}
              title={`Live Progress & Inputs from ${appointedName}`}
              emptyDescription={
                project.appointmentStatus === "approved"
                  ? `${appointedName} has approved the project! Their progress logs, hours, deliverable links, and client input requests will appear here.`
                  : "Once your appointed freelancer approves the project and submits progress updates, you can track every update and input here."
              }
            />
          </TabsContent>

          {/* Milestones Tab */}
          <TabsContent value="milestones" className="space-y-4">
            {project.milestones.length === 0 ? (
              <EmptyState
                icon={Users}
                title={
                  project.appointmentStatus === "pending_freelancer_approval"
                    ? `Awaiting ${appointedName} to approve project`
                    : "No active milestones yet"
                }
                description={
                  project.appointmentStatus === "pending_freelancer_approval"
                    ? `${appointedName} has received your project brief and appointment. Once they approve, Phase 1 and Phase 2 milestones unlock automatically.`
                    : "Appoint a specialist from your Specialist Shortlist to initialize gated Phase 1 and Phase 2 milestones."
                }
                action={
                  <Button asChild>
                    <Link href={`/projects/${project.id}/matching`}>
                      <span>Open Specialist Shortlist</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-4">
                {project.milestones.map((ms, idx) => {
                  const prevApproved =
                    idx === 0 || project.milestones[idx - 1].status === "Approved";
                  const isLocked = !prevApproved && ms.status === "Not Started";
                  return (
                    <MilestoneCard
                      key={ms.id}
                      milestone={ms}
                      isPhaseLocked={isLocked}
                      onToggleDeliverable={(msId, delId) =>
                        toggleDeliverable(project.id, msId, delId)
                      }
                      onApprove={(msId) => {
                        updateMilestoneStatus(project.id, msId, "Approved");
                        notify({
                          title: "Milestone approved",
                          description: "Next phase has been unlocked automatically.",
                          variant: "success",
                        });
                      }}
                      onRequestChanges={(msId, note) => {
                        updateMilestoneStatus(project.id, msId, "In Progress", note);
                        notify({
                          title: "Changes requested",
                          description: "Specialist notified; subsequent phase remains locked.",
                          variant: "warning",
                        });
                      }}
                    />
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Confirmed Brief Tab */}
          <TabsContent value="brief" className="space-y-5">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#8B9CFF]" />
                  <span>Confirmed Project Brief &amp; Deliverables</span>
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
                      {project.expectedDeliverables.map((d, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#929DB3]">
                      Attachments &amp; References
                    </p>
                    {project.attachments.length === 0 && project.references.length === 0 ? (
                      <p className="text-xs text-[#929DB3]">No files attached.</p>
                    ) : (
                      <ul className="space-y-1.5 text-xs text-[#B4C0FF]">
                        {project.attachments.map((a) => (
                          <li key={a.id} className="flex items-center gap-1.5">
                            <Paperclip className="h-3.5 w-3.5" />
                            <span>
                              {a.name} ({a.size})
                            </span>
                          </li>
                        ))}
                        {project.references.map((r) => (
                          <li key={r.id}>
                            <a
                              href={r.url}
                              target="_blank"
                              rel="noreferrer"
                              className="hover:underline"
                            >
                              ↗ {r.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <DeliverablesChecklistSection
              projectId={project.id}
              items={
                project.deliverablesChecklist ||
                deriveDeliverablesChecklist({
                  projectId: project.id,
                  originalBrief: project.originalBriefText,
                  requirements: project.requirements,
                  clarifications: project.clarifications,
                  expectedDeliverables: project.expectedDeliverables,
                })
              }
              clarificationsHref={`/projects/${project.id}/clarifications`}
            />

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#F4F6FC]">
                Confirmed Requirements (Quote-Verified)
              </h3>
              {confirmedReqs.map((req) => (
                <BriefRequirementCard key={req.id} requirement={req} />
              ))}
            </div>
          </TabsContent>

          {/* Team Tab */}
          <TabsContent value="team" className="space-y-4">
            {project.teamRoster.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No specialist assigned yet"
                description="Review your 5 matched candidates and select your lead specialist."
                action={
                  <Button asChild>
                    <Link href={`/projects/${project.id}/matching`}>
                      Select Specialist
                    </Link>
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {project.teamRoster.map((member) => (
                  <TeamMemberCard key={member.id} member={member} />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Scope Protection Tab */}
          <TabsContent value="scope" className="space-y-4">
            {project.scopeChangeRequests.length === 0 ? (
              <EmptyState
                icon={ShieldAlert}
                title="No scope-change requests"
                description="All current work aligns with your confirmed project brief. Any new request exceeding confirmed scope will appear here for explicit approval."
              />
            ) : (
              <div className="space-y-4">
                {project.scopeChangeRequests.map((req) => (
                  <ScopeChangeAlertCard
                    key={req.id}
                    request={req}
                    onRespond={(reqId, decision) => {
                      respondToScopeChange(project.id, reqId, decision);
                      notify({
                        title:
                          decision === "accepted"
                            ? "Scope addendum accepted"
                            : "Scope change rejected",
                        description:
                          decision === "accepted"
                            ? "Original confirmed brief remains intact with an explicit addendum."
                            : "Original confirmed scope preserved.",
                        variant: decision === "accepted" ? "success" : "warning",
                      });
                    }}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Messages & Activity Tab */}
          <TabsContent value="messages" className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-[#8B9CFF]" />
                  <span>Direct Specialist Messaging</span>
                </CardTitle>
                <Link
                  href="/messages"
                  className="text-xs font-medium text-[#8B9CFF] hover:underline"
                >
                  Open full inbox
                </Link>
              </CardHeader>
              <CardContent className="space-y-4">
                {projectConversation ? (
                  <>
                    <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                      {projectConversation.messages.map((msg) => (
                        <MessageBubble key={msg.id} message={msg} viewerRole="client" />
                      ))}
                    </div>
                    <form onSubmit={handleQuickSend} className="flex gap-2">
                      <Input
                        value={quickMessage}
                        onChange={(e) => setQuickMessage(e.target.value)}
                        placeholder={`Message ${projectConversation.participantName}...`}
                      />
                      <Button type="submit" size="icon" disabled={!quickMessage.trim()}>
                        <Send className="h-4 w-4" />
                      </Button>
                    </form>
                  </>
                ) : (
                  <p className="text-xs text-[#929DB3]">
                    Direct messaging unlocks once a specialist is selected for this project.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Project Activity History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {projectActivity.length === 0 ? (
                  <p className="text-xs text-[#929DB3]">No activity recorded yet.</p>
                ) : (
                  projectActivity.map((act) => (
                    <div
                      key={act.id}
                      className="rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[#B4C0FF]">
                          {act.actor} ({act.actorRole})
                        </span>
                        <span className="text-[#929DB3]">
                          {formatRelativeDate(act.timestamp)}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#F4F6FC]">{act.action}</p>
                      <p className="text-xs text-[#929DB3]">{act.detail}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </ClientAppShell>
  );
}
