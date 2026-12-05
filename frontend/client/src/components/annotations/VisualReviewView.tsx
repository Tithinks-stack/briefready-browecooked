"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  MessageSquareWarning,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { ClientAppShell } from "@/components/layout/ClientAppShell";
import { AnnotationCanvas } from "@/components/annotations/AnnotationCanvas";
import { AnnotationComment } from "@/components/annotations/AnnotationComment";
import { PrototypeNoticeBanner } from "@/components/shared/PrototypeNoticeBanner";
import { MilestoneStatusBadge } from "@/components/shared/ProjectStatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { useClientStore } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";
import { validateLivePreviewUrl } from "@/lib/utils";

export function VisualReviewView({ projectId }: { projectId?: string }) {
  const {
    projects,
    screenshots,
    annotations,
    addAnnotation,
    updateAnnotationStatus,
    reviewAnnotationInterpretation,
    updateMilestoneStatus,
  } = useClientStore();
  const { notify } = useMidnightToast();

  const defaultScreen =
    (projectId && screenshots.find((s) => s.projectId === projectId)) || screenshots[0];

  const [selectedScreenId, setSelectedScreenId] = useState(defaultScreen?.id || "");
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [changeDialogOpen, setChangeDialogOpen] = useState(false);
  const [changeNote, setChangeNote] = useState("");
  const [scopeWarningDetected, setScopeWarningDetected] = useState(false);

  const activeScreen =
    screenshots.find((s) => s.id === selectedScreenId) || defaultScreen;
  const activeProject = projects.find((p) => p.id === activeScreen?.projectId);
  const activeMilestone = activeProject?.milestones.find(
    (m) => m.id === activeScreen?.milestoneId
  );

  const screenAnnotations = useMemo(
    () => annotations.filter((a) => a.screenshotId === activeScreen?.id),
    [annotations, activeScreen?.id]
  );

  if (!activeScreen) {
    return (
      <ClientAppShell title="Visual Review & Annotation">
        <EmptyState
          icon={Eye}
          title="No milestone screenshots uploaded yet"
          description="Once your specialist uploads a milestone preview, you can place pins, draw regions, and review AI interpretation suggestions here."
        />
      </ClientAppShell>
    );
  }

  const handleCreateAnnotation = (draft: {
    shape: "pin" | "region";
    x: number;
    y: number;
    width?: number;
    height?: number;
    comment: string;
  }) => {
    const created = addAnnotation({
      screenshotId: activeScreen.id,
      projectId: activeScreen.projectId,
      milestoneId: activeScreen.milestoneId,
      ...draft,
    });
    setSelectedAnnotationId(created.id);

    const outOfScopeHint = /real-time|live feed|payment|billing|bloomberg/i.test(
      draft.comment
    );
    setScopeWarningDetected(outOfScopeHint);

    notify({
      title: `Annotation #${created.indexNumber} added`,
      description:
        "Mocked AI drafted an interpretation suggestion. Specialist must review before implementation.",
      variant: "success",
    });
  };

  return (
    <ClientAppShell
      title="Visual Review & Annotation"
      subtitle={`${activeScreen.title} · ${activeScreen.viewport}`}
    >
      <div className="space-y-5">
        {/* Top Controls Bar */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-72 sm:w-80">
              <Select value={activeScreen.id} onValueChange={setSelectedScreenId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {screenshots.map((scr) => (
                    <SelectItem key={scr.id} value={scr.id}>
                      {scr.title} ({scr.version})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {activeMilestone && <MilestoneStatusBadge status={activeMilestone.status} />}
            <Badge variant="secondary">Uploaded by {activeScreen.uploadedBy}</Badge>
            {activeScreen.livePreviewUrl &&
              validateLivePreviewUrl(activeScreen.livePreviewUrl).valid && (
                <a
                  href={activeScreen.livePreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--br-accent)]/35 bg-[var(--br-accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--br-accent)] hover:opacity-90"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span>Live Preview URL</span>
                </a>
              )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeProject && (
              <Button asChild variant="ghost" size="sm">
                <Link href={`/client/projects/${activeProject.id}`}>Back to Workspace</Link>
              </Button>
            )}

            {activeProject && activeMilestone && activeMilestone.status !== "Approved" && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setChangeDialogOpen(true)}
                >
                  <MessageSquareWarning className="h-4 w-4 text-[#FBBF24]" />
                  <span>Request Changes</span>
                </Button>
                <Button
                  variant="success"
                  size="sm"
                  onClick={() => {
                    updateMilestoneStatus(
                      activeProject.id,
                      activeMilestone.id,
                      "Approved"
                    );
                    notify({
                      title: "Milestone approved",
                      description: `${activeMilestone.title} approved and next phase unlocked.`,
                      variant: "success",
                    });
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Approve Milestone</span>
                </Button>
              </>
            )}
          </div>
        </div>

        <PrototypeNoticeBanner
          title="Uploaded Screenshot Visual Review (Tunnel-Ready Architecture)"
          message="This prototype annotates uploaded milestone screenshots. AI interpretations are marked as suggestions — specialists must review, edit, accept, or reject them before any code changes occur."
        />

        {scopeWarningDetected && (
          <Card className="border-[#FBBF24]/45 bg-[#FBBF24]/[0.07]">
            <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
              <div className="flex items-start gap-2.5 text-xs">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
                <div>
                  <p className="font-semibold text-[#F4F6FC]">
                    Potential Scope Expansion Detected in Annotation
                  </p>
                  <p className="text-[#929DB3]">
                    Your comment mentions capabilities outside the confirmed brief. BriefReady
                    will log this as a separate scope-change request instead of silently mutating
                    original requirements.
                  </p>
                </div>
              </div>
              {activeProject && (
                <Button asChild size="sm" variant="glass">
                  <Link href={`/client/projects/${activeProject.id}`}>View Scope Tab</Link>
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Split Canvas + Annotations Thread */}
        <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr] items-start">
          <AnnotationCanvas
            screenshot={activeScreen}
            annotations={screenAnnotations}
            selectedAnnotationId={selectedAnnotationId}
            onSelectAnnotation={setSelectedAnnotationId}
            onCreateAnnotation={handleCreateAnnotation}
          />

          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-semibold text-[#F4F6FC] flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#A78BFA]" />
                <span>Annotations &amp; AI Interpretations ({screenAnnotations.length})</span>
              </h3>
              <span className="text-xs text-[#929DB3]">Click a pin to highlight</span>
            </div>

            {screenAnnotations.length === 0 ? (
              <EmptyState
                icon={Eye}
                title="No annotations on this screen yet"
                description="Use Pin Point or Draw Circle / Region on the preview canvas to add feedback."
              />
            ) : (
              <div className="space-y-3 max-h-[760px] overflow-y-auto pr-1">
                {screenAnnotations.map((ann) => (
                  <AnnotationComment
                    key={ann.id}
                    annotation={ann}
                    selected={selectedAnnotationId === ann.id}
                    onSelect={() => setSelectedAnnotationId(ann.id)}
                    onStatusChange={(status) => {
                      updateAnnotationStatus(ann.id, status);
                      notify({
                        title: `Annotation #${ann.indexNumber} marked ${status}`,
                        variant: "success",
                      });
                    }}
                    onReviewInterpretation={(action, editedSummary) => {
                      reviewAnnotationInterpretation(ann.id, action, editedSummary);
                      notify({
                        title: `Specialist ${action} AI interpretation`,
                        description: "Status updated in the annotation audit trail.",
                        variant: action === "rejected" ? "warning" : "success",
                      });
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Request Changes Dialog */}
      <Dialog open={changeDialogOpen} onOpenChange={setChangeDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Request Visual Changes</DialogTitle>
            <DialogDescription>
              Summarize the milestone changes based on your annotations. This notifies{" "}
              {activeScreen.uploadedBy} and keeps the next phase locked.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={changeNote}
            onChange={(e) => setChangeNote(e.target.value)}
            placeholder="e.g., Please address annotations #1 and #2 and upload v2.5..."
            rows={4}
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setChangeDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!changeNote.trim()}
              onClick={() => {
                if (activeProject && activeMilestone) {
                  updateMilestoneStatus(
                    activeProject.id,
                    activeMilestone.id,
                    "In Progress",
                    changeNote.trim()
                  );
                  notify({
                    title: "Change request sent",
                    description: "Milestone returned to In Progress for specialist revisions.",
                    variant: "warning",
                  });
                }
                setChangeNote("");
                setChangeDialogOpen(false);
              }}
            >
              Submit Change Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ClientAppShell>
  );
}
