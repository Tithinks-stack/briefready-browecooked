"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Eye, Lock, Plus, UploadCloud } from "lucide-react";
import { DeveloperAppShell } from "@/components/layout/DeveloperAppShell";
import { MilestoneBoardCard } from "@/components/milestones/MilestoneBoardCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
import { formatRelativeDate, formatShortDate, validateLivePreviewUrl } from "@/lib/utils";
import { validatePreviewFile } from "@/services/apiConfig";

export default function MilestonesBoardPage() {
  const router = useRouter();
  const {
    profile,
    projects,
    activityLog,
    createMilestone,
    toggleMilestoneDeliverable,
    updateMilestoneStatus,
    attachPreviewToMilestone,
  } = useDeveloperStore();
  const { notify } = useMidnightToast();

  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id || "");
  const [createOpen, setCreateOpen] = useState(false);
  const [previewTargetMsId, setPreviewTargetMsId] = useState<string | null>(null);

  // New milestone form state
  const [msName, setMsName] = useState("");
  const [msDesc, setMsDesc] = useState("");
  const [msPhase, setMsPhase] = useState("4");
  const [msOwner, setMsOwner] = useState("");
  const [msDue, setMsDue] = useState("2026-12-28");
  const [msDeliverables, setMsDeliverables] = useState("Component QA\nClient visual walkthrough");

  // Attach preview state
  const [previewTitle, setPreviewTitle] = useState("");
  const [previewVersion, setPreviewVersion] = useState("v2.5");
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewImage, setPreviewImage] = useState("/mockups/treasury-preview-v2.svg");
  const [previewError, setPreviewError] = useState<string | null>(null);

  const project = projects.find((p) => p.id === selectedProjectId) || projects[0];
  if (!project) {
    return (
      <DeveloperAppShell
        title="Milestones & Deliverable Previews"
        subtitle="Sequential phases stay locked until the preceding milestone is approved"
      >
        <EmptyState
          icon={CheckCircle2}
          title="No active project milestones yet"
          description="Accepted project workspaces and their sequential milestones will appear here."
        />
      </DeveloperAppShell>
    );
  }

  const projectLogs = activityLog.filter((a) => a.projectId === project.id);

  const handleCreateMilestone = () => {
    if (!msName.trim()) return;
    createMilestone(project.id, {
      phaseNumber: Number(msPhase),
      phaseTitle: `Phase ${msPhase} · Specialist Deliverable`,
      name: msName.trim(),
      description: msDesc.trim() || "Gated project milestone.",
      assignedOwner:
        msOwner || project.teamMembers[0]?.name || profile.fullName || "Specialist",
      dueDate: msDue,
      deliverables: msDeliverables
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    });
    notify({
      title: "Milestone added to sequential board",
      variant: "success",
    });
    setMsName("");
    setMsDesc("");
    setCreateOpen(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validatePreviewFile(file);
    if (!check.valid) {
      setPreviewError(check.error || "Invalid preview file.");
      return;
    }
    setPreviewError(null);
    if (!previewTitle) setPreviewTitle(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string" && file.type.startsWith("image/")) {
        setPreviewImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitPreview = () => {
    if (!previewTargetMsId || !previewTitle.trim()) return;
    if (previewUrl.trim()) {
      const urlCheck = validateLivePreviewUrl(previewUrl);
      if (!urlCheck.valid) {
        setPreviewError(urlCheck.reason || "Invalid live preview URL.");
        return;
      }
    }
    attachPreviewToMilestone({
      projectId: project.id,
      milestoneId: previewTargetMsId,
      title: previewTitle.trim(),
      version: previewVersion.trim() || "v1.0",
      imageUrl: previewImage,
      livePreviewUrl: previewUrl.trim() || undefined,
      kind: "screenshot",
    });
    notify({
      title: "Preview attached & milestone submitted for client review",
      variant: "success",
    });
    setPreviewTargetMsId(null);
    setPreviewTitle("");
    setPreviewUrl("");
    router.push("/reviews");
  };

  return (
    <DeveloperAppShell
      title="Milestones & Sequential Timeline"
      subtitle="Phases unlock sequentially after client approval — attach previews when ready for review"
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

          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Define New Milestone</span>
          </Button>
        </div>

        {/* Sequential Phase Timeline */}
        <div className="rounded-2xl border border-white/[0.10] bg-white/[0.04] p-5 backdrop-blur-xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#929DB3]">
            Sequential Phase Workflow (Next phase unlocks only after client approves current phase)
          </p>
          <div className="grid gap-3 md:grid-cols-3">
            {project.milestones.map((ms, idx) => {
              const prevApproved =
                idx === 0 || project.milestones[idx - 1].status === "Approved";
              const locked = !prevApproved && ms.status === "Not started";
              const Icon =
                ms.status === "Approved"
                  ? CheckCircle2
                  : ms.status === "In review"
                    ? Eye
                    : locked
                      ? Lock
                      : Clock;
              return (
                <div
                  key={ms.id}
                  className={`rounded-xl border p-3.5 ${
                    ms.status === "Approved"
                      ? "border-[#34D399]/35 bg-[#34D399]/[0.07]"
                      : ms.status === "In review"
                        ? "border-[#FBBF24]/35 bg-[#FBBF24]/[0.07]"
                        : locked
                          ? "border-white/[0.08] bg-[#0D1425]/60 opacity-70"
                          : "border-[#8B9CFF]/35 bg-[#8B9CFF]/[0.08]"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#929DB3]">
                      Phase {ms.phaseNumber}
                    </span>
                    <Icon className="h-4 w-4 text-[#8B9CFF]" />
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#F4F6FC] line-clamp-1">
                    {ms.name}
                  </p>
                  <p className="mt-1 text-[11px] text-[#929DB3]">
                    {locked
                      ? "Locked until previous phase approved"
                      : `${ms.status} · Due ${formatShortDate(ms.dueDate)}`}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Milestone Cards + Activity Log */}
        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            {project.milestones.map((ms, idx) => {
              const prevApproved =
                idx === 0 || project.milestones[idx - 1].status === "Approved";
              const isLocked = !prevApproved && ms.status === "Not started";
              return (
                <MilestoneBoardCard
                  key={ms.id}
                  milestone={ms}
                  isPhaseLocked={isLocked}
                  onToggleDeliverable={(delId) =>
                    toggleMilestoneDeliverable(project.id, ms.id, delId)
                  }
                  onStatusChange={(status) => {
                    updateMilestoneStatus(project.id, ms.id, status);
                    notify({
                      title: `Milestone moved to "${status}"`,
                      variant: "success",
                    });
                  }}
                  onOpenPreviewUpload={() => {
                    setPreviewTargetMsId(ms.id);
                    setPreviewTitle(`${ms.name} Preview`);
                  }}
                />
              );
            })}
          </div>

          <Card className="h-fit">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                Phase, Approval &amp; Scope Activity Log
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {projectLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-3.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#B4C0FF]">{log.actor}</span>
                    <span className="text-[#929DB3]">{formatRelativeDate(log.timestamp)}</span>
                  </div>
                  <p className="font-medium text-[#F4F6FC]">{log.action}</p>
                  <p className="text-[#929DB3]">{log.detail}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Create Milestone Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Define New Phase &amp; Milestone</DialogTitle>
            <DialogDescription>
              Assign ownership, target date, and deliverables for {project.title}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Phase Number</Label>
                <Input
                  type="number"
                  min={1}
                  value={msPhase}
                  onChange={(e) => setMsPhase(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Due Date</Label>
                <Input
                  type="date"
                  value={msDue}
                  onChange={(e) => setMsDue(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Milestone Name</Label>
              <Input
                value={msName}
                onChange={(e) => setMsName(e.target.value)}
                placeholder="e.g., Phase 4 · Localization QA"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Assigned Owner</Label>
              <Select
                value={msOwner || project.teamMembers[0]?.name || ""}
                onValueChange={setMsOwner}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {project.teamMembers.map((m) => (
                    <SelectItem key={m.id} value={m.name}>
                      {m.name} ({m.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={msDesc}
                onChange={(e) => setMsDesc(e.target.value)}
                rows={2}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Deliverables (one per line)</Label>
              <Textarea
                value={msDeliverables}
                onChange={(e) => setMsDeliverables(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateMilestone}>Create Milestone</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Attach Preview Dialog */}
      <Dialog
        open={Boolean(previewTargetMsId)}
        onOpenChange={(open) => {
          if (!open) setPreviewTargetMsId(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Submit Phase Preview for Client Review</DialogTitle>
            <DialogDescription>
              Upload a screenshot/image (primary workflow) and optionally include a validated live preview URL.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {previewError && (
              <div className="rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/10 px-3 py-2 text-xs text-[#FB7185]">
                {previewError}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
              <div className="space-y-1.5">
                <Label>Preview Title</Label>
                <Input
                  value={previewTitle}
                  onChange={(e) => setPreviewTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Version</Label>
                <Input
                  value={previewVersion}
                  onChange={(e) => setPreviewVersion(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Upload Screenshot / Image (PNG, JPG, WEBP, SVG, PDF · max 10MB)</Label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/[0.18] bg-white/[0.03] px-4 py-5 text-xs text-[#F4F6FC] hover:border-[#8B9CFF]/50">
                <UploadCloud className="h-4 w-4 text-[#8B9CFF]" />
                <span>Choose preview file from disk</span>
                <input type="file" className="hidden" onChange={handleFileChange} />
              </label>
            </div>

            <div className="space-y-1.5">
              <Label>Optional Live Preview URL (P1 · HTTP/HTTPS validated)</Label>
              <Input
                value={previewUrl}
                onChange={(e) => setPreviewUrl(e.target.value)}
                placeholder="https://preview-tunnel.example.com"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPreviewTargetMsId(null)}>
              Cancel
            </Button>
            <Button onClick={handleSubmitPreview}>
              Submit Preview &amp; Mark In Review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DeveloperAppShell>
  );
}
