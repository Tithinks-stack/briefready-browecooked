"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { ClientAppShell } from "@/components/layout/ClientAppShell";
import { FreelancerCard } from "@/components/freelancers/FreelancerCard";
import { FreelancerComparison } from "@/components/freelancers/FreelancerComparison";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmationDialog } from "@/components/shared/ConfirmationDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { useClientStore } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";
import { FreelancerCandidate } from "@/types";

export function FreelancerMatchingView({ projectId }: { projectId?: string }) {
  const router = useRouter();
  const { projects, freelancers, selectFreelancerForProject } = useClientStore();
  const { notify } = useMidnightToast();

  const [selectedProjectId, setSelectedProjectId] = useState(
    projectId || projects.find((p) => p.status === "matching")?.id || projects[0]?.id || ""
  );
  const project =
    projects.find((p) => p.id === (projectId || selectedProjectId)) || projects[0];

  const [search, setSearch] = useState("");
  const [skillFilter, setSkillFilter] = useState("all");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [previewFreelancer, setPreviewFreelancer] =
    useState<FreelancerCandidate | null>(null);
  const [confirmCandidate, setConfirmCandidate] =
    useState<FreelancerCandidate | null>(null);

  const shortlist = useMemo(() => {
    if (!project) return freelancers.slice(0, 5);
    const ids = project.shortlistedFreelancerIds;
    return ids.length > 0
      ? freelancers.filter((f) => ids.includes(f.id))
      : freelancers.slice(0, 5);
  }, [project, freelancers]);

  const allSkills = useMemo(() => {
    const set = new Set<string>();
    shortlist.forEach((f) => f.skills.forEach((s) => set.add(s)));
    return Array.from(set).sort();
  }, [shortlist]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shortlist.filter((f) => {
      const matchesSkill = skillFilter === "all" || f.skills.includes(skillFilter);
      const matchesQuery =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.title.toLowerCase().includes(q) ||
        f.skills.some((s) => s.toLowerCase().includes(q));
      return matchesSkill && matchesQuery;
    });
  }, [shortlist, search, skillFilter]);

  const comparedCandidates = shortlist.filter((f) => compareIds.includes(f.id));

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 3
          ? [...prev.slice(1), id]
          : [...prev, id]
    );
  };

  if (!project) {
    return (
      <ClientAppShell
        title="Specialist Shortlist"
        subtitle="Match admin-approved specialists to your project briefs"
      >
        <EmptyState
          icon={ShieldCheck}
          title="Create a project brief to shortlist specialists"
          description={
            freelancers.length > 0
              ? `${freelancers.length} approved specialist(s) are available once you create a project brief.`
              : "No projects or approved specialists available yet. Create a project brief to get started."
          }
          action={
            <Button asChild>
              <Link href="/projects/new">Create Project Brief</Link>
            </Button>
          }
        />
      </ClientAppShell>
    );
  }

  return (
    <ClientAppShell
      title="Curated Specialist Shortlist"
      subtitle={`5 vetted matches tailored for ${project.title} (Private shortlist · No public bidding)`}
    >
      <div className="space-y-6">
        {/* Privacy / No-Marketplace Banner */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-[#8B9CFF]/25 bg-[#8B9CFF]/[0.07] p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#8B9CFF]" />
            <div className="text-xs sm:text-sm">
              <p className="font-semibold text-[#F4F6FC]">
                Curated Private Shortlist — Not an Open Marketplace
              </p>
              <p className="text-[#929DB3] mt-0.5">
                Only these {shortlist.length} matched specialists can view your brief summary.
                Compare proposals side-by-side and select one to launch your Project Workspace.
              </p>
            </div>
          </div>

          {!projectId && (
            <div className="w-full lg:w-72 shrink-0">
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
          )}
        </div>

        {/* Search & Skill Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#929DB3]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search shortlisted specialists by name, title, or skill..."
              className="pl-10"
            />
          </div>
          <div className="w-full sm:w-56">
            <Select value={skillFilter} onValueChange={setSkillFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by skill" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Matched Skills</SelectItem>
                {allSkills.map((skill) => (
                  <SelectItem key={skill} value={skill}>
                    {skill}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Side-by-Side Comparison */}
        {comparedCandidates.length > 0 && (
          <FreelancerComparison
            candidates={comparedCandidates}
            onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
            onSelectSpecialist={(c) => setConfirmCandidate(c)}
          />
        )}

        {/* Shortlist Cards */}
        {filtered.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching shortlisted specialists"
            description="Clear your skill filter or search term to view all 5 curated matches."
            action={
              <Button
                variant="glass"
                onClick={() => {
                  setSearch("");
                  setSkillFilter("all");
                }}
              >
                Reset Filters
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4">
            {filtered.map((candidate) => (
              <FreelancerCard
                key={candidate.id}
                freelancer={candidate}
                isSelectedForProject={project.selectedFreelancerId === candidate.id}
                isCompared={compareIds.includes(candidate.id)}
                onToggleCompare={toggleCompare}
                onPreviewProfile={setPreviewFreelancer}
                onSelectSpecialist={setConfirmCandidate}
              />
            ))}
          </div>
        )}
      </div>

      {/* Profile & Tailored Proposal Preview Dialog */}
      <Dialog
        open={Boolean(previewFreelancer)}
        onOpenChange={(open) => {
          if (!open) setPreviewFreelancer(null);
        }}
      >
        {previewFreelancer && (
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle>{previewFreelancer.name}</DialogTitle>
                <Badge variant="violet">
                  <Sparkles className="h-3 w-3" />
                  <span>{previewFreelancer.matchScore}% Fit</span>
                </Badge>
              </div>
              <DialogDescription>
                {previewFreelancer.title} · {previewFreelancer.location} ({previewFreelancer.timezone})
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 text-sm">
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#929DB3]">
                <span className="inline-flex items-center gap-1 text-[#F4F6FC] font-medium">
                  <Star className="h-3.5 w-3.5 text-[#FBBF24] fill-[#FBBF24]" />
                  {previewFreelancer.rating.toFixed(2)} ({previewFreelancer.ratingCount} ratings)
                </span>
                <span>{previewFreelancer.completionRatio}% completion ratio</span>
                <span>{previewFreelancer.projectsCompleted} projects completed</span>
              </div>

              <div className="rounded-xl border border-white/[0.10] bg-white/[0.04] p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8B9CFF]">
                  Tailored Proposal Summary
                </p>
                <p className="text-sm text-[#F4F6FC] leading-relaxed">
                  {previewFreelancer.tailoredProposal.summary}
                </p>
                <p className="text-xs text-[#929DB3] pt-1">
                  Estimated Timeline:{" "}
                  <span className="text-[#F4F6FC] font-medium">
                    {previewFreelancer.tailoredProposal.estimatedTimeline}
                  </span>
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#929DB3]">
                  Proposed Phase Approach
                </p>
                <ul className="space-y-1.5">
                  {previewFreelancer.tailoredProposal.proposedApproach.map((stepText, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs sm:text-sm text-[#F4F6FC]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" />
                      <span>{stepText}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <DialogFooter>
              <Button variant="ghost" onClick={() => setPreviewFreelancer(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  const chosen = previewFreelancer;
                  setPreviewFreelancer(null);
                  setConfirmCandidate(chosen);
                }}
              >
                Select {previewFreelancer.name}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      {/* Confirm Specialist Selection */}
      <ConfirmationDialog
        open={Boolean(confirmCandidate)}
        onOpenChange={(open) => {
          if (!open) setConfirmCandidate(null);
        }}
        title={`Select ${confirmCandidate?.name} for ${project.title}?`}
        description="This activates your Project Workspace, assigns Phase 1 milestones, and keeps Phase 2 locked until Phase 1 receives your approval."
        confirmLabel="Confirm & Open Workspace"
        onConfirm={() => {
          if (!confirmCandidate) return;
          selectFreelancerForProject(project.id, confirmCandidate.id);
          notify({
            title: "Specialist selected",
            description: `${confirmCandidate.name} is now leading ${project.title}.`,
            variant: "success",
          });
          router.push(`/projects/${project.id}`);
        }}
      />
    </ClientAppShell>
  );
}
