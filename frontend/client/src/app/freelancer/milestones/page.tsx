"use client";

import React, { useState } from "react";
import { Plus, UploadCloud } from "lucide-react";
import { FreelancerAppShell } from "@/components/freelancer/FreelancerAppShell";
import { FreelancerMilestoneCard } from "@/components/freelancer/FreelancerMilestoneCard";
import { AttachPreviewModal } from "@/components/freelancer/AttachPreviewModal";
import { MilestoneTimeline } from "@/components/milestones/MilestoneTimeline";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";
import { Milestone } from "@/types";

export default function FreelancerMilestonesPage() {
  const {
    authSession,
    freelancerProfile,
    projects,
    screenshots,
    annotations,
    toggleDeliverable,
    updateMilestoneStatus,
    createMilestone,
  } = useUnifiedWorkspace();
  const { notify } = useMidnightToast();

  const projectsWithMilestones = projects.filter((p) => p.milestones.length > 0);
  const defaultProject =
    projects.find((p) => p.id === "proj-northstar") ||
    projectsWithMilestones[0] ||
    projects[0];

  const [selectedProjectId, setSelectedProjectId] = useState(defaultProject?.id || "");
  const [attachModalOpen, setAttachModalOpen] = useState(false);
  const [selectedMilestoneForPreview, setSelectedMilestoneForPreview] =
    useState<Milestone | null>(null);

  const [newMilestoneOpen, setNewMilestoneOpen] = useState(false);
  const [msTitle, setMsTitle] = useState("");
  const [msDescription, setMsDescription] = useState("");
  const [msDueDate, setMsDueDate] = useState("2025-07-05");
  const [msDeliverablesText, setMsDeliverablesText] = useState(
    "Production build verification\nAnnotated visual sign-off package"
  );

  const activeProject =
    projects.find((p) => p.id === selectedProjectId) || defaultProject;

  if (!activeProject) {
    return (
      <FreelancerAppShell title="Milestones & Deliverables">
        <p className="text-sm text-[#929DB3]">No projects available yet.</p>
      </FreelancerAppShell>
    );
  }

  const handleCreateMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim()) return;
    const nextPhase = activeProject.milestones.length + 1;
    const deliverables = msDeliverablesText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    createMilestone(activeProject.id, {
      phaseNumber: nextPhase,
      phaseTitle: `Phase ${nextPhase}`,
      title: msTitle.trim(),
      description:
        msDescription.trim() || "Defined specialist delivery milestone awaiting Client review.",
      assignedSpecialist: authSession?.displayName || freelancerProfile.fullName,
      dueDate: msDueDate,
      deliverables: deliverables.length > 0 ? deliverables : ["Milestone deliverable build"],
    });

    notify({
      title: `Phase ${nextPhase} created`,
      description: `${msTitle.trim()} is now visible to both Client and Freelancer.`,
      variant: "success",
    });

    setMsTitle("");
    setMsDescription("");
    setNewMilestoneOpen(false);
  };

  return (
    <FreelancerAppShell
      title="Milestones & Deliverable Previews"
      subtitle="Upload versioned previews, check off deliverables, and submit phases for Client review"
    >
      <div className="space-y-6">
        {/* Top Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="w-full sm:w-80">
            <Select value={activeProject.id} onValueChange={setSelectedProjectId}>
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

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="glass"
              size="sm"
              onClick={() => setNewMilestoneOpen(true)}
            >
              <Plus className="h-4 w-4" />
              <span>Define Milestone</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setSelectedMilestoneForPreview(null);
                setAttachModalOpen(true);
              }}
            >
              <UploadCloud className="h-4 w-4" />
              <span>Attach Preview &amp; Submit</span>
            </Button>
          </div>
        </div>

        {/* Sequential Gate Timeline */}
        <Card>
          <CardContent className="p-5">
            <MilestoneTimeline milestones={activeProject.milestones} />
          </CardContent>
        </Card>

        {/* Milestone Cards */}
        <div className="space-y-4">
          {activeProject.milestones.map((ms, idx) => {
            const prevApproved =
              idx === 0 || activeProject.milestones[idx - 1].status === "Approved";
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
                  toggleDeliverable(activeProject.id, ms.id, delId)
                }
                onStartWork={() => {
                  updateMilestoneStatus(activeProject.id, ms.id, "In Progress");
                  notify({
                    title: `${ms.phaseTitle} started`,
                    description: "Milestone status updated to In Progress.",
                    variant: "success",
                  });
                }}
                onMarkReadyForReview={() => {
                  updateMilestoneStatus(activeProject.id, ms.id, "In Review");
                  notify({
                    title: "Submitted for Client Review",
                    description:
                      "Client can now annotate and approve or request changes on this milestone.",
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
        </div>
      </div>

      {/* Attach Preview Modal */}
      <AttachPreviewModal
        open={attachModalOpen}
        onOpenChange={setAttachModalOpen}
        project={activeProject}
        initialMilestone={selectedMilestoneForPreview}
      />

      {/* Define New Milestone Dialog */}
      <Dialog open={newMilestoneOpen} onOpenChange={setNewMilestoneOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Define New Phase Milestone</DialogTitle>
            <DialogDescription>
              Add a structured milestone to <strong>{activeProject.title}</strong>.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateMilestone} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#929DB3]">Milestone Title</label>
              <Input
                value={msTitle}
                onChange={(e) => setMsTitle(e.target.value)}
                placeholder="e.g., Security Audit & Handoff Documentation"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#929DB3]">Description</label>
              <Textarea
                value={msDescription}
                onChange={(e) => setMsDescription(e.target.value)}
                rows={3}
                placeholder="Scope summary for this delivery phase..."
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#929DB3]">Target Due Date</label>
              <Input
                type="date"
                value={msDueDate}
                onChange={(e) => setMsDueDate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#929DB3]">
                Deliverables (one per line)
              </label>
              <Textarea
                value={msDeliverablesText}
                onChange={(e) => setMsDeliverablesText(e.target.value)}
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setNewMilestoneOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!msTitle.trim()}>
                Create Milestone
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </FreelancerAppShell>
  );
}
