"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  MessageSquare,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { DeveloperAppShell } from "@/components/layout/DeveloperAppShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDeveloperStore } from "@/hooks/useDeveloperStore";
import { useMidnightToast } from "@/components/ui/toast";
import { getInitials } from "@/lib/utils";

export default function TeamWorkspacePage() {
  const {
    projects,
    directoryUsers,
    threads,
    addTeamMember,
    removeTeamMember,
    updateTeamMemberAssignment,
  } = useDeveloperStore();
  const { notify } = useMidnightToast();

  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id || "");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteMode, setInviteMode] = useState<"directory" | "email">("directory");
  const [dirUserId, setDirUserId] = useState(directoryUsers[0]?.id || "");
  const [customName, setCustomName] = useState("");
  const [customEmail, setCustomEmail] = useState("");
  const [role, setRole] = useState("Frontend Developer");
  const [specialty, setSpecialty] = useState("");
  const [phaseNum, setPhaseNum] = useState("2");

  const project = projects.find((p) => p.id === selectedProjectId) || projects[0];
  if (!project) {
    return (
      <DeveloperAppShell
        title="Team Workspace"
        subtitle="Manage specialist collaborators assigned to your active projects"
      >
        <EmptyState
          icon={Users}
          title="No active project team yet"
          description="Once you accept a project invitation, you can add and assign specialist team members here."
        />
      </DeveloperAppShell>
    );
  }

  const specialistThreads = threads.filter(
    (t) => t.projectId === project.id && t.threadType === "specialist-internal"
  );

  const handleAddMember = () => {
    if (inviteMode === "directory") {
      const user = directoryUsers.find((u) => u.id === dirUserId);
      if (!user) return;
      addTeamMember(project.id, {
        name: user.name,
        email: user.email,
        role: user.role,
        specialty: specialty.trim() || user.specialty,
        avatarColor: user.avatarColor,
        isLead: false,
        assignedPhases: [Number(phaseNum)],
        assignedTasks: [`Phase ${phaseNum} execution`],
      });
      notify({
        title: `${user.name} added to team`,
        description: `Assigned to Phase ${phaseNum} (${user.role}).`,
        variant: "success",
      });
    } else {
      if (!customName.trim() || !customEmail.includes("@") || !specialty.trim()) return;
      addTeamMember(project.id, {
        name: customName.trim(),
        email: customEmail.trim(),
        role,
        specialty: specialty.trim(),
        avatarColor: "from-sky-400 to-indigo-500",
        isLead: false,
        assignedPhases: [Number(phaseNum)],
        assignedTasks: [`Phase ${phaseNum} deliverable support`],
      });
      notify({
        title: `Invited ${customName.trim()}`,
        description: `Added as ${role} with specialty "${specialty.trim()}".`,
        variant: "success",
      });
      setCustomName("");
      setCustomEmail("");
      setSpecialty("");
    }
    setInviteOpen(false);
  };

  return (
    <DeveloperAppShell
      title="Team Workspace"
      subtitle="Assemble specialists, assign phases & milestone ownership, and oversee all team threads"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="w-full sm:w-80">
            <Select value={project.id} onValueChange={setSelectedProjectId}>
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

          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus className="h-4 w-4" />
            <span>Add Teammate</span>
          </Button>
        </div>

        {/* Team Roster Grid */}
        <div className="grid gap-4 md:grid-cols-2">
          {project.teamMembers.map((member) => (
            <Card key={member.id}>
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${member.avatarColor} text-xs font-bold text-[#080D1A]`}
                    >
                      {getInitials(member.name)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-base font-semibold text-[#F4F6FC]">
                          {member.name}
                        </h3>
                        <Badge variant={member.isLead ? "default" : "secondary"}>
                          {member.role}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#929DB3]">{member.email}</p>
                      <p className="mt-1 text-xs text-[#B4C0FF]">
                        Specialty: {member.specialty}
                      </p>
                    </div>
                  </div>

                  {!member.isLead && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${member.name}`}
                      onClick={() => {
                        removeTeamMember(project.id, member.id);
                        notify({
                          title: `Removed ${member.name} from project`,
                          variant: "warning",
                        });
                      }}
                      className="text-[#929DB3] hover:text-[#FB7185]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#929DB3]">
                      Assigned Phases: {member.assignedPhases.map((p) => `P${p}`).join(", ")}
                    </span>
                    <span className="font-semibold text-[#F4F6FC]">
                      {member.progressPct}%
                    </span>
                  </div>
                  <Progress value={member.progressPct} />
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-3 text-xs space-y-1.5">
                  <p className="font-semibold uppercase tracking-wider text-[10px] text-[#929DB3]">
                    Assigned Responsibilities
                  </p>
                  {member.assignedTasks.map((t, i) => (
                    <p key={i} className="text-[#F4F6FC]">
                      • {t}
                    </p>
                  ))}
                  <div className="pt-1 flex items-center gap-2">
                    <span className="text-[#929DB3]">Reassign Phase:</span>
                    {[1, 2, 3].map((pNum) => {
                      const has = member.assignedPhases.includes(pNum);
                      return (
                        <button
                          key={pNum}
                          type="button"
                          onClick={() => {
                            const nextPhases = has
                              ? member.assignedPhases.filter((x) => x !== pNum)
                              : [...member.assignedPhases, pNum].sort();
                            if (nextPhases.length === 0) return;
                            updateTeamMemberAssignment(project.id, member.id, {
                              assignedPhases: nextPhases,
                            });
                          }}
                          className={`rounded-md px-2 py-0.5 text-[11px] border transition-colors ${
                            has
                              ? "border-[#8B9CFF]/50 bg-[#8B9CFF]/20 text-[#F4F6FC]"
                              : "border-white/[0.10] text-[#929DB3]"
                          }`}
                        >
                          P{pNum}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Lead Oversight of Specialist Message Threads */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#8B9CFF]" />
                <span>Specialist Message Threads (Lead Visibility)</span>
              </CardTitle>
              <CardDescription>
                As Project Lead, you can monitor and participate in every specialist conversation thread.
              </CardDescription>
            </div>
            <Button asChild size="sm" variant="glass">
              <Link href="/messages">Open Full Messaging</Link>
            </Button>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            {specialistThreads.map((thr) => (
              <Link
                key={thr.id}
                href="/messages"
                className="rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-4 hover:border-white/[0.18] transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#F4F6FC]">
                    {thr.participantName}
                  </span>
                  <Badge variant="secondary">{thr.participantRole}</Badge>
                </div>
                <p className="text-xs text-[#929DB3] line-clamp-2">
                  {thr.messages[thr.messages.length - 1]?.content}
                </p>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Add Teammate Modal */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#8B9CFF]" />
              <span>Add Specialist Teammate</span>
            </DialogTitle>
            <DialogDescription>
              Select an existing BriefReady specialist or invite by email. Every teammate must have an assigned specialty.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={inviteMode === "directory" ? "default" : "glass"}
                onClick={() => setInviteMode("directory")}
              >
                Existing Platform User
              </Button>
              <Button
                type="button"
                size="sm"
                variant={inviteMode === "email" ? "default" : "glass"}
                onClick={() => setInviteMode("email")}
              >
                Invite by Email
              </Button>
            </div>

            {inviteMode === "directory" ? (
              <div className="space-y-2">
                <Label>Select Platform Specialist</Label>
                <Select value={dirUserId} onValueChange={setDirUserId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {directoryUsers.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name} — {u.role}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Full Name</Label>
                  <Input
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Alex Rivera"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={customEmail}
                    onChange={(e) => setCustomEmail(e.target.value)}
                    placeholder="alex@studio.dev"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Team Role</Label>
                  <Select value={role} onValueChange={setRole}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Frontend Developer">Frontend Developer</SelectItem>
                      <SelectItem value="Backend Developer">Backend Developer</SelectItem>
                      <SelectItem value="UI/UX Designer">UI/UX Designer</SelectItem>
                      <SelectItem value="Content Specialist">Content Specialist</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Assigned Specialty</Label>
                <Input
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="e.g., Motion & Accessibility QA"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Assign Phase</Label>
                <Select value={phaseNum} onValueChange={setPhaseNum}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Phase 1</SelectItem>
                    <SelectItem value="2">Phase 2</SelectItem>
                    <SelectItem value="3">Phase 3</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddMember}>
              <Plus className="h-4 w-4" />
              <span>Add to Project Team</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DeveloperAppShell>
  );
}
