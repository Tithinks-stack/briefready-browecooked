"use client";

import React, { useMemo, useState } from "react";
import { Eye, Sparkles, UploadCloud } from "lucide-react";
import { DeveloperAppShell } from "@/components/layout/DeveloperAppShell";
import { AnnotationViewerCanvas } from "@/components/annotations/AnnotationViewerCanvas";
import { AIInterpretationPanel } from "@/components/annotations/AIInterpretationPanel";
import { PrototypeBanner } from "@/components/shared/PrototypeBanner";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { validatePreviewFile } from "@/services/apiConfig";
import { validateLivePreviewUrl } from "@/lib/utils";

export default function VisualReviewsPage() {
  const {
    projects,
    previews,
    annotations,
    attachPreviewToMilestone,
    decideAnnotationInterpretation,
    resolveAnnotation,
  } = useDeveloperStore();
  const { notify } = useMidnightToast();

  const [selectedPreviewId, setSelectedPreviewId] = useState(previews[0]?.id || "");
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  const [uploadProjectId, setUploadProjectId] = useState(projects[0]?.id || "");
  const [uploadTitle, setUploadTitle] = useState("Updated Treasury Preview");
  const [uploadVersion, setUploadVersion] = useState("v2.5");
  const [uploadUrl, setUploadUrl] = useState("");
  const [uploadImage, setUploadImage] = useState("/mockups/treasury-preview-v2.svg");
  const [uploadError, setUploadError] = useState<string | null>(null);

  const activePreview =
    previews.find((p) => p.id === selectedPreviewId) || previews[0];

  const previewAnnotations = useMemo(
    () => annotations.filter((a) => a.previewId === activePreview?.id),
    [annotations, activePreview?.id]
  );

  const targetProj = projects.find((p) => p.id === uploadProjectId) || projects[0];
  const targetMs = targetProj?.milestones.find((m) => m.status !== "Approved") || targetProj?.milestones[0];

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validatePreviewFile(file);
    if (!check.valid) {
      setUploadError(check.error || "Invalid file.");
      return;
    }
    setUploadError(null);
    setUploadTitle(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string" && file.type.startsWith("image/")) {
        setUploadImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitNewPreview = () => {
    if (!targetProj || !targetMs || !uploadTitle.trim()) return;
    if (uploadUrl.trim()) {
      const check = validateLivePreviewUrl(uploadUrl);
      if (!check.valid) {
        setUploadError(check.reason || "Invalid URL.");
        return;
      }
    }
    const created = attachPreviewToMilestone({
      projectId: targetProj.id,
      milestoneId: targetMs.id,
      title: uploadTitle.trim(),
      version: uploadVersion.trim() || "v1.0",
      imageUrl: uploadImage,
      livePreviewUrl: uploadUrl.trim() || undefined,
      kind: "screenshot",
    });
    setSelectedPreviewId(created.id);
    setUploadOpen(false);
    notify({
      title: "Updated preview uploaded",
      description: `${created.title} (${created.version}) submitted for client re-review.`,
      variant: "success",
    });
  };

  return (
    <DeveloperAppShell
      title="Reviews and Feedback"
      subtitle="Inspect client pin/region annotations, evaluate AI interpretations, and resolve feedback"
    >
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-72 sm:w-80">
              <Select
                value={activePreview?.id || ""}
                onValueChange={setSelectedPreviewId}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {previews.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.title} ({p.version})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {activePreview && (
              <Badge variant="default">Uploaded by {activePreview.uploadedBy}</Badge>
            )}
          </div>

          <Button onClick={() => setUploadOpen(true)}>
            <UploadCloud className="h-4 w-4" />
            <span>Submit Updated Preview</span>
          </Button>
        </div>

        <PrototypeBanner
          title="Human-in-the-Loop VLM Interpretation"
          message="AI interpretations in the right panel are non-binding suggestions. Review, Edit, Accept, or Reject each suggestion before modifying code, then mark feedback Resolved once updated."
        />

        {!activePreview ? (
          <EmptyState
            icon={Eye}
            title="No previews submitted yet"
            description="Upload a phase screenshot or image preview to collect client visual annotations."
          />
        ) : (
          <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr] items-start">
            <AnnotationViewerCanvas
              preview={activePreview}
              annotations={previewAnnotations}
              selectedId={selectedAnnotationId}
              onSelectAnnotation={setSelectedAnnotationId}
            />

            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-sm font-semibold text-[#F4F6FC] flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#A78BFA]" />
                  <span>Client Annotations &amp; AI Panel ({previewAnnotations.length})</span>
                </h2>
              </div>

              {previewAnnotations.length === 0 ? (
                <EmptyState
                  icon={Eye}
                  title="No annotations on this preview"
                  description="Client feedback pins and circled regions will appear here."
                />
              ) : (
                <div className="space-y-3 max-h-[760px] overflow-y-auto pr-1">
                  {previewAnnotations.map((ann) => (
                    <AIInterpretationPanel
                      key={ann.id}
                      annotation={ann}
                      selected={selectedAnnotationId === ann.id}
                      onSelect={() => setSelectedAnnotationId(ann.id)}
                      onDecision={(dec, edited) => {
                        decideAnnotationInterpretation(ann.id, dec, edited);
                        notify({
                          title: `Interpretation ${dec}`,
                          description:
                            dec === "rejected"
                              ? "Annotation returned to Open for manual handling."
                              : "Ready to implement and mark resolved.",
                          variant: dec === "rejected" ? "warning" : "success",
                        });
                      }}
                      onResolve={() => {
                        resolveAnnotation(ann.id);
                        notify({
                          title: `Annotation #${ann.indexNumber} resolved`,
                          description: "Client can now review your updated preview.",
                          variant: "success",
                        });
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Upload Updated Preview Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Submit Deliverable Preview</DialogTitle>
            <DialogDescription>
              Primary: Upload screenshot/image (PNG, JPG, WEBP, SVG, PDF up to 10MB). Optional: Live Preview URL.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {uploadError && (
              <div className="rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/10 px-3 py-2 text-xs text-[#FB7185]">
                {uploadError}
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Project</Label>
              <Select value={uploadProjectId} onValueChange={setUploadProjectId}>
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
            <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
              <div className="space-y-1.5">
                <Label>Preview Title</Label>
                <Input
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Version</Label>
                <Input
                  value={uploadVersion}
                  onChange={(e) => setUploadVersion(e.target.value)}
                />
              </div>
            </div>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/[0.18] bg-white/[0.03] px-4 py-5 text-xs text-[#F4F6FC] hover:border-[#8B9CFF]/50">
              <UploadCloud className="h-4 w-4 text-[#8B9CFF]" />
              <span>Attach screenshot or image file</span>
              <input type="file" className="hidden" onChange={handleFilePick} />
            </label>
            <div className="space-y-1.5">
              <Label>Optional Live Preview URL (P1)</Label>
              <Input
                value={uploadUrl}
                onChange={(e) => setUploadUrl(e.target.value)}
                placeholder="https://staging-preview.example.com"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmitNewPreview}>Upload &amp; Notify Client</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DeveloperAppShell>
  );
}
