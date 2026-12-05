"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FileText } from "lucide-react";
import { DeveloperAppShell } from "@/components/layout/DeveloperAppShell";
import { ProposalEditorCard } from "@/components/proposals/ProposalEditorCard";
import { PrototypeBanner } from "@/components/shared/PrototypeBanner";
import { EmptyState } from "@/components/shared/EmptyState";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDeveloperStore } from "@/hooks/useDeveloperStore";
import { useMidnightToast } from "@/components/ui/toast";
import { ProposalStatus } from "@/types";

export default function ProposalsPage() {
  const router = useRouter();
  const {
    profile,
    proposals,
    saveProposalEdit,
    createOrRegenerateProposalDraft,
    submitProposal,
    withdrawProposal,
    acceptSelectedProject,
    declineSelectedProject,
  } = useDeveloperStore();
  const { notify } = useMidnightToast();

  const [statusFilter, setStatusFilter] = useState<"all" | ProposalStatus>("all");

  const filtered = proposals.filter(
    (p) => statusFilter === "all" || p.status === statusFilter
  );

  const canAcceptProjects = profile.activeRole === "freelancer";

  return (
    <DeveloperAppShell
      title="My Proposals"
      subtitle="AI-assisted proposal builder with strict master-brief fidelity verification"
    >
      <div className="space-y-6">
        <PrototypeBanner
          title="Brief-Fidelity Guardrail"
          message="Proposals preserve Confirmed quotes and open questions from the master brief. Unverified commitments or altered requirements trigger fidelity warnings before submission."
        />

        <Tabs
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as "all" | ProposalStatus)}
        >
          <TabsList>
            <TabsTrigger value="all">All ({proposals.length})</TabsTrigger>
            <TabsTrigger value="Draft">Draft</TabsTrigger>
            <TabsTrigger value="Submitted">Submitted</TabsTrigger>
            <TabsTrigger value="Selected">Selected</TabsTrigger>
            <TabsTrigger value="Declined">Declined</TabsTrigger>
            <TabsTrigger value="Withdrawn">Withdrawn</TabsTrigger>
          </TabsList>
        </Tabs>

        {filtered.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No proposals in this status"
            description="Open any project invitation to generate and edit a grounded proposal."
          />
        ) : (
          <div className="space-y-5">
            {filtered.map((prop) => (
              <ProposalEditorCard
                key={prop.id}
                proposal={prop}
                canAcceptProjects={canAcceptProjects}
                onSaveEdit={(updates) => {
                  saveProposalEdit(prop.id, updates);
                  notify({
                    title: "Proposal saved & fidelity checked",
                    variant: "success",
                  });
                }}
                onRegenerateDraft={() => {
                  createOrRegenerateProposalDraft(prop.invitationId);
                  notify({
                    title: "Regenerated grounded AI draft",
                    description: "Confirmed quotes and open questions refreshed.",
                    variant: "success",
                  });
                }}
                onSubmitProposal={() => {
                  submitProposal(prop.id);
                  notify({
                    title: "Proposal submitted",
                    description: `Sent to ${prop.clientName}.`,
                    variant: "success",
                  });
                }}
                onWithdrawProposal={() => {
                  withdrawProposal(prop.id);
                  notify({
                    title: "Proposal withdrawn",
                    variant: "warning",
                  });
                }}
                onAcceptProject={() => {
                  const created = acceptSelectedProject(prop.id);
                  if (created) {
                    notify({
                      title: "Project accepted! You are now Project Lead",
                      description: `Workspace initialized for ${created.title}.`,
                      variant: "success",
                    });
                    router.push(`/projects/${created.id}`);
                  }
                }}
                onDeclineProject={() => {
                  declineSelectedProject(prop.id);
                  notify({
                    title: "Project declined",
                    description: "The next shortlisted specialist can now be considered.",
                    variant: "warning",
                  });
                }}
              />
            ))}
          </div>
        )}
      </div>
    </DeveloperAppShell>
  );
}
