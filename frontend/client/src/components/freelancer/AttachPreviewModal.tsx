"use client";

import React, { useEffect, useState } from "react";
import { Globe, Image as ImageIcon, ShieldAlert, UploadCloud } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";
import { validateLivePreviewUrl, validatePreviewFile } from "@/lib/utils";
import { Milestone, Project, ReviewScreenshot } from "@/types";

const MOCKUP_PRESETS = [
  {
    label: "Northstar Treasury Dashboard (v2.5 SVG)",
    url: "/mockups/treasury-preview-v2.svg",
  },
  {
    label: "Fintech Executive Dashboard (SVG)",
    url: "/mockups/fintech-dashboard-v2.svg",
  },
  {
    label: "Mobile Approval Queue (SVG)",
    url: "/mockups/mobile-portal-v3.svg",
  },
  {
    label: "Clinical Operations Preview (SVG)",
    url: "/mockups/clinical-preview-v1.svg",
  },
  {
    label: "Guided Onboarding Flow (SVG)",
    url: "/mockups/onboarding-flow-v1.svg",
  },
];

interface AttachPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project;
  initialMilestone?: Milestone | null;
  onAttached?: (created: ReviewScreenshot) => void;
}

export function AttachPreviewModal({
  open,
  onOpenChange,
  project,
  initialMilestone,
  onAttached,
}: AttachPreviewModalProps) {
  const { screenshots, attachPreviewToMilestone } = useUnifiedWorkspace();
  const { notify } = useMidnightToast();

  const defaultMilestoneId =
    initialMilestone?.id ||
    project.milestones.find((m) => m.status !== "Approved")?.id ||
    project.milestones[0]?.id ||
    "";

  const [milestoneId, setMilestoneId] = useState(defaultMilestoneId);
  const [title, setTitle] = useState("");
  const [version, setVersion] = useState("v2.5");
  const [viewport, setViewport] = useState("Desktop 1440×900");
  const [selectedPreset, setSelectedPreset] = useState(MOCKUP_PRESETS[0].url);
  const [uploadedDataUrl, setUploadedDataUrl] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [livePreviewUrl, setLivePreviewUrl] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const msId =
      initialMilestone?.id ||
      project.milestones.find((m) => m.status !== "Approved")?.id ||
      project.milestones[0]?.id ||
      "";
    setMilestoneId(msId);
    const ms = project.milestones.find((m) => m.id === msId);
    const existingForMilestone = screenshots.filter((s) => s.milestoneId === msId);
    const nextPatch = existingForMilestone.length + 4;
    setTitle(ms ? `${ms.title} — Review Build` : `${project.title} Preview`);
    setVersion(`v2.${nextPatch}`);
    setUploadedDataUrl(null);
    setUploadedFileName(null);
    setLivePreviewUrl("");
    setErrorMessage(null);
  }, [open, initialMilestone, project, screenshots]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);

    const check = validatePreviewFile(file);
    if (!check.valid) {
      setErrorMessage(check.error || "Unsupported preview file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setUploadedDataUrl(reader.result);
        setUploadedFileName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!milestoneId) {
      setErrorMessage("Please select a target milestone.");
      return;
    }

    const trimmedUrl = livePreviewUrl.trim();
    if (trimmedUrl) {
      const urlCheck = validateLivePreviewUrl(trimmedUrl);
      if (!urlCheck.valid) {
        setErrorMessage(urlCheck.reason || "Invalid preview URL.");
        return;
      }
    }

    const imageUrl = uploadedDataUrl || selectedPreset;
    const created = attachPreviewToMilestone({
      projectId: project.id,
      milestoneId,
      title: title.trim() || `${project.title} Preview`,
      version: version.trim() || "v2.5",
      imageUrl,
      livePreviewUrl: trimmedUrl || undefined,
      viewport: viewport.trim() || "Desktop 1440×900",
      kind: uploadedDataUrl ? "image" : "screenshot",
    });

    notify({
      title: `Preview ${created.version} submitted for Client review`,
      description:
        "Milestone moved to In Review and synced to the Client's Visual Review workspace.",
      variant: "success",
    });

    onAttached?.(created);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UploadCloud className="h-5 w-5 text-[var(--br-accent)]" />
            <span>Submit Deliverable Preview</span>
          </DialogTitle>
          <DialogDescription>
            Attach a versioned screenshot or preview build for{" "}
            <strong>{project.title}</strong>. Submitting automatically moves the
            selected milestone to <strong>In Review</strong> so the Client can annotate and
            approve it.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMessage && (
            <div className="flex items-start gap-2 rounded-xl border border-[#FB7185]/35 bg-[#FB7185]/10 p-3 text-xs text-[#FB7185]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#929DB3]">Target Milestone</label>
            <Select value={milestoneId} onValueChange={setMilestoneId}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a milestone..." />
              </SelectTrigger>
              <SelectContent>
                {project.milestones.map((ms) => (
                  <SelectItem key={ms.id} value={ms.id}>
                    {ms.phaseTitle}: {ms.title} ({ms.status})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-[#929DB3]">Preview Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Executive Cashflow & Dual-Signoff Queue"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#929DB3]">Version</label>
              <Input
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="v2.5"
                required
              />
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-[#F4F6FC] flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5 text-[#8B9CFF]" />
                <span>Visual Artifact (Upload File or Built-in Mockup)</span>
              </label>
            </div>

            <div className="space-y-2">
              <Select value={selectedPreset} onValueChange={setSelectedPreset}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MOCKUP_PRESETS.map((preset) => (
                    <SelectItem key={preset.url} value={preset.url}>
                      {preset.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 py-1.5 text-xs text-[#F4F6FC] hover:bg-white/[0.08]">
                  <UploadCloud className="h-3.5 w-3.5 text-[#A78BFA]" />
                  <span>{uploadedFileName ? `Selected: ${uploadedFileName}` : "Or upload PNG / JPG / SVG"}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {uploadedDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setUploadedDataUrl(null);
                      setUploadedFileName(null);
                    }}
                    className="text-xs text-[#929DB3] hover:text-[#F4F6FC]"
                  >
                    Use preset instead
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#929DB3] flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-[#8B9CFF]" />
                <span>Live Staging URL (Optional)</span>
              </label>
              <Input
                type="url"
                value={livePreviewUrl}
                onChange={(e) => setLivePreviewUrl(e.target.value)}
                placeholder="https://staging.example.com"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#929DB3]">Viewport</label>
              <Input
                value={viewport}
                onChange={(e) => setViewport(e.target.value)}
                placeholder="Desktop 1440×900"
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">
              <UploadCloud className="h-4 w-4" />
              <span>Submit Preview &amp; Request Review</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
