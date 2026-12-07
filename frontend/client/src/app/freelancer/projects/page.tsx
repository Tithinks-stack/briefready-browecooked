"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  FolderKanban,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { FreelancerAppShell } from "@/components/freelancer/FreelancerAppShell";
import { ClientAppointmentProfileBox } from "@/components/freelancer/ClientAppointmentProfileBox";
import { ProjectStatusBadge } from "@/components/shared/ProjectStatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";
import {
  computeProjectLiveProgress,
  computeTotalLoggedHours,
} from "@/lib/projectMetrics";
import { formatShortDate } from "@/lib/utils";
import { Project } from "@/types";

export default function FreelancerProjectsPage() {
  const { projects, screenshots, annotations, respondToProjectAppointment } =
    useUnifiedWorkspace();
  const { notify } = useMidnightToast();

  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const pendingApprovals = projects.filter(
    (p) => p.appointmentStatus === "pending_freelancer_approval"
  );
  const sharedProjects = projects.filter(
    (p) =>
      p.appointmentStatus === "approved" ||
      (p.appointmentStatus !== "pending_freelancer_approval" &&
        p.appointmentStatus !== "declined" &&
        (p.milestones.length > 0 ||
          p.status === "in_progress" ||
          p.status === "awaiting_approval" ||
          p.status === "completed"))
  );

  const handleDecision = async (proj: Project, decision: "approved" | "declined") => {
    setBusyId(proj.id);
    try {
      await respondToProjectAppointment(proj.id, decision, notes[proj.id]);
      notify({
        title:
          decision === "approved"
            ? `Approved "${proj.title}"`
            : `Declined "${proj.title}"`,
        description:
          decision === "approved"
            ? "You can now log progress & inputs and submit milestone previews."
            : "Client notified of your decision.",
        variant: decision === "approved" ? "success" : "warning",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <FreelancerAppShell
      title="Projects & Client Appointments"
      subtitle="Review client project appointments to approve or decline, and manage active workspaces"
    >
      <div className="space-y-6">
        {/* Pending Appointments */}
        {pendingApprovals.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#FBBF24] flex items-center gap-2">
              <Clock className="h-4 w-4" />
              <span>Pending Your Approval ({pendingApprovals.length})</span>
            </h2>

            <div className="grid gap-4">
              {pendingApprovals.map((proj) => (
                <Card
                  key={proj.id}
                  className="border-[#FBBF24]/45 bg-gradient-to-br from-[#FBBF24]/[0.08] via-white/[0.03] to-transparent"
                >
                  <CardContent className="p-5 space-y-3.5">
                    <ClientAppointmentProfileBox project={proj} compact />

                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="warning">Awaiting Your Approval</Badge>
                          <Badge variant="violet">{proj.category}</Badge>
                          <Badge variant="secondary">
                            Client: {proj.clientName || "Client"}
                          </Badge>
                        </div>
                        <h3 className="text-base font-bold text-[#F4F6FC]">{proj.title}</h3>
                      </div>
                      <span className="text-xs text-[#929DB3] inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5 text-[#8B9CFF]" />
                        {formatShortDate(proj.targetStartDate)} →{" "}
                        {formatShortDate(proj.targetEndDate)}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-[#929DB3] leading-relaxed">
                      {proj.originalBriefText || proj.summary}
                    </p>

                    {proj.appointmentNote && (
                      <div className="rounded-xl border border-[#8B9CFF]/25 bg-[#8B9CFF]/[0.07] p-3 text-xs text-[#F4F6FC]">
                        <span className="font-semibold text-[#B4C0FF]">Client Note: </span>
                        {proj.appointmentNote}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
                      <Input
                        value={notes[proj.id] || ""}
                        onChange={(e) =>
                          setNotes((prev) => ({ ...prev, [proj.id]: e.target.value }))
                        }
                        placeholder="Optional response message to client..."
                        className="flex-1"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="glass" size="sm">
                          <Link href={`/freelancer/projects/${proj.id}`}>
                            <span>Full Details</span>
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busyId === proj.id}
                          onClick={() => void handleDecision(proj, "declined")}
                          className="border-[#FB7185]/45 text-[#FB7185] hover:bg-[#FB7185]/15"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Decline</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={busyId === proj.id}
                          onClick={() => void handleDecision(proj, "approved")}
                          className="bg-emerald-500 text-[#080D1A] hover:bg-emerald-400"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Active Approved Projects */}
        {sharedProjects.length === 0 && pendingApprovals.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No assigned projects yet"
            description="Once a client appoints you for a project, you'll see the full requirements here to approve or decline."
          />
        ) : sharedProjects.length > 0 ? (
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#929DB3]">
              Approved &amp; Active Projects ({sharedProjects.length})
            </h2>
            <div className="grid gap-5 md:grid-cols-2">
              {sharedProjects.map((project) => {
                const approved = project.milestones.filter(
                  (m) => m.status === "Approved"
                ).length;
                const livePct = computeProjectLiveProgress(project);
                const loggedHours = computeTotalLoggedHours(project);
                const projectScreens = screenshots.filter(
                  (s) => s.projectId === project.id
                );
                const openAnns = annotations.filter(
                  (a) => a.projectId === project.id && a.status !== "Resolved"
                ).length;

                return (
                  <Link
                    key={project.id}
                    href={`/freelancer/projects/${project.id}`}
                    className="block group"
                  >
                    <Card interactive className="h-full">
                      <CardContent className="flex h-full flex-col justify-between p-5 sm:p-6 gap-4">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1 min-w-0">
                              <p className="text-[11px] font-medium uppercase tracking-wider text-[#A78BFA]">
                                {project.category}
                              </p>
                              <h3 className="truncate text-base font-semibold text-[#F4F6FC] group-hover:text-[#B4C0FF] transition-colors">
                                {project.title}
                              </h3>
                            </div>
                            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#929DB3] group-hover:text-[#8B9CFF]" />
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <ProjectStatusBadge status={project.status} />
                            <Badge variant="success">
                              <TrendingUp className="h-3 w-3" />
                              <span>{livePct}% Live</span>
                            </Badge>
                            <Badge variant="secondary">
                              {projectScreens.length} preview{" "}
                              {projectScreens.length === 1 ? "version" : "versions"}
                            </Badge>
                            {openAnns > 0 && (
                              <Badge variant="warning">
                                <Eye className="h-3 w-3" />
                                <span>{openAnns} open feedback</span>
                              </Badge>
                            )}
                          </div>

                          <p className="line-clamp-2 text-xs text-[#929DB3] leading-relaxed">
                            {project.summary}
                          </p>
                        </div>

                        <div className="space-y-3 pt-3 border-t border-white/[0.07]">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-[#929DB3]">
                                Progress ({approved}/{project.milestones.length} milestones ·{" "}
                                {loggedHours}h logged)
                              </span>
                              <span className="font-semibold text-[#F4F6FC]">{livePct}%</span>
                            </div>
                            <Progress value={livePct} />
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-[#929DB3]">
                            <span className="inline-flex items-center gap-1.5">
                              <CalendarDays className="h-3.5 w-3.5 text-[#8B9CFF]" />
                              Target {formatShortDate(project.targetEndDate)}
                            </span>
                            <span className="text-[#F4F6FC]">
                              Client: {project.clientName || "Assigned Client"}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </FreelancerAppShell>
  );
}
