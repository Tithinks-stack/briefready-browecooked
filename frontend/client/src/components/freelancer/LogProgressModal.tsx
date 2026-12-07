"use client";

import React, { useEffect, useState } from "react";
import { Send, TrendingUp } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";
import { computeProjectLiveProgress } from "@/lib/projectMetrics";
import { ProgressHealth, Project } from "@/types";

export function LogProgressModal({
  open,
  onOpenChange,
  project,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project;
}) {
  const { submitFreelancerProgress } = useUnifiedWorkspace();
  const { notify } = useMidnightToast();

  const [progressPercent, setProgressPercent] = useState<number>(
    computeProjectLiveProgress(project)
  );
  const [hoursSpent, setHoursSpent] = useState<string>("2");
  const [milestoneId, setMilestoneId] = useState<string>(
    project.milestones.find((m) => m.status !== "Approved")?.id || "none"
  );
  const [health, setHealth] = useState<ProgressHealth>("On Track");
  const [summary, setSummary] = useState("");
  const [deliverableInputUrl, setDeliverableInputUrl] = useState("");
  const [deliverableInputNote, setDeliverableInputNote] = useState("");
  const [clientInputNeeded, setClientInputNeeded] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setProgressPercent(computeProjectLiveProgress(project));
    setHoursSpent("2");
    setMilestoneId(
      project.milestones.find((m) => m.status !== "Approved")?.id || "none"
    );
    setHealth("On Track");
    setSummary("");
    setDeliverableInputUrl("");
    setDeliverableInputNote("");
    setClientInputNeeded("");
  }, [open, project]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    setSubmitting(true);
    try {
      const selectedMs = project.milestones.find((m) => m.id === milestoneId);
      await submitFreelancerProgress({
        projectId: project.id,
        progressPercent,
        hoursSpent: hoursSpent ? Number(hoursSpent) : undefined,
        milestoneId: selectedMs?.id,
        milestoneTitle: selectedMs?.title,
        summary: summary.trim(),
        deliverableInputUrl: deliverableInputUrl.trim() || undefined,
        deliverableInputNote: deliverableInputNote.trim() || undefined,
        clientInputNeeded: clientInputNeeded.trim() || undefined,
        health,
      });

      notify({
        title: `Progress updated (${progressPercent}%)`,
        description: `Client "${project.clientName || "Client"}" can now see your update and updated dashboard graphs.`,
        variant: "success",
      });
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#8B9CFF]" />
            <span>Log Progress &amp; Client Inputs</span>
          </DialogTitle>
          <DialogDescription>
            Submit progress for <strong>{project.title}</strong>. Updates sync immediately to both your dashboard graphs and the client&apos;s workspace.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <Label>Overall Project Progress (%)</Label>
              <span className="font-bold text-[#8B9CFF]">{progressPercent}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={progressPercent}
              onChange={(e) => setProgressPercent(Number(e.target.value))}
              className="w-full accent-[#8B9CFF]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="hours-spent">Hours Logged</Label>
              <Input
                id="hours-spent"
                type="number"
                min={0}
                step={0.5}
                value={hoursSpent}
                onChange={(e) => setHoursSpent(e.target.value)}
                placeholder="e.g. 4"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Delivery Status</Label>
              <Select
                value={health}
                onValueChange={(v) => setHealth(v as ProgressHealth)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="On Track">On Track</SelectItem>
                  <SelectItem value="Ahead of Schedule">Ahead of Schedule</SelectItem>
                  <SelectItem value="Needs Client Input">Needs Client Input</SelectItem>
                  <SelectItem value="At Risk">At Risk / Blocked</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {project.milestones.length > 0 && (
            <div className="space-y-1.5">
              <Label>Linked Milestone (Optional)</Label>
              <Select value={milestoneId} onValueChange={setMilestoneId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select milestone..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">General Project Update</SelectItem>
                  {project.milestones.map((ms) => (
                    <SelectItem key={ms.id} value={ms.id}>
                      {ms.phaseTitle}: {ms.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="prog-summary">Work Completed &amp; Progress Summary *</Label>
            <Textarea
              id="prog-summary"
              rows={3}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Describe what you built, tested, or completed in this update..."
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prog-url">Deliverable / Demo / Repo Link (Optional)</Label>
              <Input
                id="prog-url"
                value={deliverableInputUrl}
                onChange={(e) => setDeliverableInputUrl(e.target.value)}
                placeholder="https://staging.example.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prog-note">Input / Notes for Client (Optional)</Label>
              <Input
                id="prog-note"
                value={deliverableInputNote}
                onChange={(e) => setDeliverableInputNote(e.target.value)}
                placeholder="Test credentials, design notes..."
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="client-input">Questions / Inputs Needed from Client (Optional)</Label>
            <Input
              id="client-input"
              value={clientInputNeeded}
              onChange={(e) => setClientInputNeeded(e.target.value)}
              placeholder="e.g., Please confirm brand copy or API key access..."
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !summary.trim()}>
              <Send className="h-4 w-4" />
              <span>{submitting ? "Syncing..." : "Submit Progress to Client"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
