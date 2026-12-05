"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  FileText,
  Link2,
  Paperclip,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { ClientAppShell } from "@/components/layout/ClientAppShell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useClientStore } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";
import { ProjectAttachment, ProjectReference } from "@/types";
import { cn } from "@/lib/utils";

const WIZARD_STEPS = [
  { id: 1, label: "Project Info" },
  { id: 2, label: "Description" },
  { id: 3, label: "References" },
  { id: 4, label: "Requirements" },
  { id: 5, label: "Timeline" },
  { id: 6, label: "Review & Submit" },
];

export default function CreateProjectWizardPage() {
  const router = useRouter();
  const { createProjectFromWizard } = useClientStore();
  const { notify } = useMidnightToast();

  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Web Application · B2B SaaS");
  const [originalBriefText, setOriginalBriefText] = useState("");
  const [references, setReferences] = useState<ProjectReference[]>([]);
  const [refLabel, setRefLabel] = useState("");
  const [refUrl, setRefUrl] = useState("");
  const [attachments, setAttachments] = useState<ProjectAttachment[]>([]);
  const [deliverables, setDeliverables] = useState<string[]>([
    "Interactive Next.js prototype",
    "Responsive desktop & mobile views",
  ]);
  const [newDeliverable, setNewDeliverable] = useState("");
  const [constraints, setConstraints] = useState<string[]>([
    "Next.js App Router + TypeScript",
  ]);
  const [newConstraint, setNewConstraint] = useState("");
  const [targetStartDate, setTargetStartDate] = useState("2026-12-12");
  const [targetEndDate, setTargetEndDate] = useState("2027-01-16");
  const [cadence, setCadence] = useState("Weekly gated milestone review");
  const [stepError, setStepError] = useState<string | null>(null);

  const validateCurrentStep = (): boolean => {
    setStepError(null);
    if (step === 1 && title.trim().length < 4) {
      setStepError("Please provide a project title (at least 4 characters).");
      return false;
    }
    if (step === 2 && originalBriefText.trim().length < 30) {
      setStepError(
        "Please describe your project goals in at least 30 characters so AI Brief Analysis can extract confirmed quotes."
      );
      return false;
    }
    if (step === 4 && deliverables.length === 0) {
      setStepError("Add at least one expected deliverable.");
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(6, s + 1));
  };

  const handleAddReference = () => {
    if (!refLabel.trim() || !refUrl.trim()) return;
    setReferences((prev) => [
      ...prev,
      {
        id: `ref-${Date.now()}`,
        label: refLabel.trim(),
        url: refUrl.startsWith("http") ? refUrl.trim() : `https://${refUrl.trim()}`,
      },
    ]);
    setRefLabel("");
    setRefUrl("");
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const added: ProjectAttachment[] = Array.from(files).map((f) => ({
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: f.name,
      size: `${Math.max(12, Math.round(f.size / 1024))} KB`,
      type: f.name.endsWith(".pdf")
        ? "pdf"
        : f.name.match(/\.(png|jpg|jpeg|svg|webp)$/i)
          ? "image"
          : "doc",
      uploadedAt: new Date().toISOString(),
    }));
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = "";
  };

  const handleAddDeliverable = () => {
    if (!newDeliverable.trim()) return;
    setDeliverables((prev) => [...prev, newDeliverable.trim()]);
    setNewDeliverable("");
  };

  const handleAddConstraint = () => {
    if (!newConstraint.trim()) return;
    setConstraints((prev) => [...prev, newConstraint.trim()]);
    setNewConstraint("");
  };

  const handleSubmitProject = () => {
    const created = createProjectFromWizard({
      title: title.trim(),
      category,
      originalBriefText: originalBriefText.trim(),
      expectedDeliverables: deliverables,
      technicalConstraints: constraints,
      targetStartDate,
      targetEndDate,
      cadence,
      references,
      attachments,
    });

    notify({
      title: "Brief submitted for AI analysis",
      description: `Extracted confirmed quotes & gaps for "${created.title}".`,
      variant: "success",
    });

    router.push(`/projects/${created.id}/brief`);
  };

  const progressValue = Math.round((step / WIZARD_STEPS.length) * 100);

  return (
    <ClientAppShell
      title="Create Project · Guided Brief Intake"
      subtitle="Structure your project requirements cleanly before specialist matching"
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Stepper Header */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8B9CFF]">
                Step {step} of {WIZARD_STEPS.length} — {WIZARD_STEPS[step - 1].label}
              </span>
              <span className="text-xs text-[#929DB3]">{progressValue}% Complete</span>
            </div>
            <Progress value={progressValue} />
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
              {WIZARD_STEPS.map((item) => {
                const isCurrent = item.id === step;
                const isDone = item.id < step;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id <= step) setStep(item.id);
                    }}
                    className={cn(
                      "rounded-xl border px-2.5 py-2 text-left text-xs transition-all",
                      isCurrent
                        ? "border-[#8B9CFF]/50 bg-[#8B9CFF]/15 text-[#F4F6FC] font-semibold"
                        : isDone
                          ? "border-[#34D399]/30 bg-[#34D399]/10 text-[#34D399] cursor-pointer"
                          : "border-white/[0.07] bg-white/[0.02] text-[#929DB3] cursor-default"
                    )}
                  >
                    <span className="block text-[10px] opacity-75">0{item.id}</span>
                    <span className="truncate block">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Step Body */}
        <Card>
          <CardHeader>
            <CardTitle>{WIZARD_STEPS[step - 1].label}</CardTitle>
            <CardDescription>
              {step === 1 && "Give your project a clear name and category."}
              {step === 2 &&
                "Describe what you need in plain language. BriefReady extracts exact quotes from this text as Confirmed requirements."}
              {step === 3 &&
                "Attach reference URLs, brand decks, wireframes, or spec files (mocked upload in prototype)."}
              {step === 4 &&
                "Specify concrete deliverables and any technical constraints specialists must respect."}
              {step === 5 &&
                "Set expected start/target dates and milestone signoff cadence."}
              {step === 6 &&
                "Review your complete brief before running the mocked AI Brief Analysis."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {stepError && (
              <div className="rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/10 px-4 py-3 text-xs text-[#FB7185]">
                {stepError}
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                {step === 1 && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="proj-title">Project Title</Label>
                      <Input
                        id="proj-title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g., Meridian Investor Data Room Portal"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Project Category</Label>
                      <Select value={category} onValueChange={setCategory}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Web Application · B2B SaaS">
                            Web Application · B2B SaaS
                          </SelectItem>
                          <SelectItem value="Design System · UI Engineering">
                            Design System · UI Engineering
                          </SelectItem>
                          <SelectItem value="FinTech Portal · Analytics">
                            FinTech Portal · Analytics
                          </SelectItem>
                          <SelectItem value="AI Workflow Interface">
                            AI Workflow Interface
                          </SelectItem>
                          <SelectItem value="Customer Onboarding Experience">
                            Customer Onboarding Experience
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}

                {step === 2 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="proj-brief">Project Description &amp; Goals</Label>
                      <button
                        type="button"
                        onClick={() =>
                          setOriginalBriefText(
                            "We need a dark-mode customer analytics workspace built with Next.js and TypeScript for enterprise account managers. Users should filter accounts by renewal risk and export PDF executive summaries. Support for team-level permissions is important, though exact role tiers can be confirmed during clarification."
                          )
                        }
                        className="text-xs font-medium text-[#8B9CFF] hover:underline"
                      >
                        Insert sample brief
                      </button>
                    </div>
                    <Textarea
                      id="proj-brief"
                      rows={7}
                      value={originalBriefText}
                      onChange={(e) => setOriginalBriefText(e.target.value)}
                      placeholder="Describe your product, target users, core workflows, and constraints..."
                    />
                    <p className="text-xs text-[#929DB3]">
                      Tip: Write specific sentences. Any unambiguous statement will be quoted
                      verbatim under <span className="text-[#34D399]">Confirmed</span>; open
                      questions will be surfaced under{" "}
                      <span className="text-[#FBBF24]">Unclear / Missing</span>.
                    </p>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-5">
                    <div className="space-y-3">
                      <Label>Reference URLs</Label>
                      <div className="grid gap-2.5 sm:grid-cols-[1fr_1.4fr_auto]">
                        <Input
                          value={refLabel}
                          onChange={(e) => setRefLabel(e.target.value)}
                          placeholder="Label (e.g. Inspiration UI)"
                        />
                        <Input
                          value={refUrl}
                          onChange={(e) => setRefUrl(e.target.value)}
                          placeholder="https://linear.app"
                        />
                        <Button type="button" variant="glass" onClick={handleAddReference}>
                          <Plus className="h-4 w-4" />
                          <span>Add URL</span>
                        </Button>
                      </div>
                      {references.length > 0 && (
                        <div className="space-y-2">
                          {references.map((r) => (
                            <div
                              key={r.id}
                              className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0D1425]/60 px-3.5 py-2.5 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Link2 className="h-3.5 w-3.5 text-[#8B9CFF] shrink-0" />
                                <span className="font-medium text-[#F4F6FC]">{r.label}</span>
                                <span className="truncate text-[#929DB3]">{r.url}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setReferences((prev) => prev.filter((x) => x.id !== r.id))
                                }
                                className="text-[#929DB3] hover:text-[#FB7185]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      <Label>File Attachments (Supabase Storage Ready)</Label>
                      <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.16] bg-white/[0.03] px-6 py-8 text-center transition-colors hover:border-[#8B9CFF]/50 hover:bg-white/[0.05]">
                        <UploadCloud className="mb-2 h-7 w-7 text-[#8B9CFF]" />
                        <span className="text-sm font-medium text-[#F4F6FC]">
                          Click to attach wireframes, PDFs, or spec documents
                        </span>
                        <span className="mt-1 text-xs text-[#929DB3]">
                          Prototype stores file metadata locally without external upload
                        </span>
                        <input
                          type="file"
                          multiple
                          className="hidden"
                          onChange={handleFileSelect}
                        />
                      </label>

                      {attachments.length > 0 && (
                        <div className="space-y-2">
                          {attachments.map((att) => (
                            <div
                              key={att.id}
                              className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0D1425]/60 px-3.5 py-2.5 text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <Paperclip className="h-3.5 w-3.5 text-[#A78BFA]" />
                                <span className="font-medium text-[#F4F6FC]">{att.name}</span>
                                <span className="text-[#929DB3]">({att.size})</span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setAttachments((prev) =>
                                    prev.filter((x) => x.id !== att.id)
                                  )
                                }
                                className="text-[#929DB3] hover:text-[#FB7185]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-5">
                    <div className="space-y-3">
                      <Label>Expected Deliverables</Label>
                      <div className="flex gap-2">
                        <Input
                          value={newDeliverable}
                          onChange={(e) => setNewDeliverable(e.target.value)}
                          placeholder="Add deliverable (e.g., Admin permission matrix UI)"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddDeliverable();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="glass"
                          onClick={handleAddDeliverable}
                        >
                          Add
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {deliverables.map((d, idx) => (
                          <Badge key={idx} variant="default" className="py-1 px-3 gap-2">
                            <span>{d}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setDeliverables((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="hover:text-[#FB7185]"
                            >
                              ×
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Label>Technical &amp; Compliance Constraints</Label>
                      <div className="flex gap-2">
                        <Input
                          value={newConstraint}
                          onChange={(e) => setNewConstraint(e.target.value)}
                          placeholder="Add constraint (e.g., WCAG AA contrast, SOC2 logging)"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddConstraint();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="glass"
                          onClick={handleAddConstraint}
                        >
                          Add
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {constraints.map((c, idx) => (
                          <Badge key={idx} variant="secondary" className="py-1 px-3 gap-2">
                            <span>{c}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setConstraints((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="hover:text-[#FB7185]"
                            >
                              ×
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {step === 5 && (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="start-date">Target Kickoff Date</Label>
                        <Input
                          id="start-date"
                          type="date"
                          value={targetStartDate}
                          onChange={(e) => setTargetStartDate(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="end-date">Desired Delivery Target</Label>
                        <Input
                          id="end-date"
                          type="date"
                          value={targetEndDate}
                          onChange={(e) => setTargetEndDate(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Review &amp; Communication Cadence</Label>
                      <Select value={cadence} onValueChange={setCadence}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Weekly gated milestone review">
                            Weekly gated milestone review
                          </SelectItem>
                          <SelectItem value="Twice-weekly async visual check-in">
                            Twice-weekly async visual check-in
                          </SelectItem>
                          <SelectItem value="Bi-weekly phase signoff">
                            Bi-weekly phase signoff
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                {step === 6 && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-white/[0.10] bg-[#0D1425]/70 p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs text-[#8B9CFF] font-medium">{category}</p>
                          <h3 className="text-lg font-bold text-[#F4F6FC]">{title}</h3>
                        </div>
                        <Badge variant="violet">
                          <CalendarDays className="h-3 w-3" />
                          <span>
                            {targetStartDate} → {targetEndDate}
                          </span>
                        </Badge>
                      </div>

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#929DB3] mb-1">
                          Submitted Project Brief
                        </p>
                        <p className="text-sm text-[#F4F6FC] leading-relaxed">
                          {originalBriefText}
                        </p>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#929DB3] mb-1.5">
                            Deliverables ({deliverables.length})
                          </p>
                          <ul className="space-y-1 text-xs text-[#F4F6FC]">
                            {deliverables.map((d, i) => (
                              <li key={i} className="flex items-center gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" />
                                <span>{d}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#929DB3] mb-1.5">
                            References &amp; Files
                          </p>
                          <p className="text-xs text-[#929DB3] flex items-center gap-1.5">
                            <FileText className="h-3.5 w-3.5 text-[#8B9CFF]" />
                            {references.length} URL(s) · {attachments.length} attachment(s)
                          </p>
                          <p className="mt-1 text-xs text-[#929DB3]">Cadence: {cadence}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Wizard Navigation Footer */}
            <div className="flex items-center justify-between border-t border-white/[0.08] pt-4">
              <Button
                type="button"
                variant="ghost"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Previous</span>
              </Button>

              {step < 6 ? (
                <Button type="button" onClick={handleNext}>
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="button" onClick={handleSubmitProject}>
                  <Sparkles className="h-4 w-4" />
                  <span>Submit &amp; Run AI Brief Analysis</span>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </ClientAppShell>
  );
}
