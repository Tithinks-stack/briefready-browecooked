"use client";

import React, { useState } from "react";
import { MailCheck, Search } from "lucide-react";
import { DeveloperAppShell } from "@/components/layout/DeveloperAppShell";
import { InvitationCard } from "@/components/invitations/InvitationCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDeveloperStore } from "@/hooks/useDeveloperStore";

export default function InvitationsPage() {
  const { invitations } = useDeveloperStore();
  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState("all");

  const filtered = invitations.filter((inv) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      inv.projectTitle.toLowerCase().includes(q) ||
      inv.clientName.toLowerCase().includes(q) ||
      inv.requiredSkills.some((s) => s.toLowerCase().includes(q));
    const matchesTab = statusTab === "all" || inv.projectStatus === statusTab;
    return matchesSearch && matchesTab;
  });

  return (
    <DeveloperAppShell
      title="Project Invitations"
      subtitle="Shortlisted project opportunities matched to your profile — inspect full briefs before proposing"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#929DB3]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invitations by project, client, or skill..."
              className="pl-10"
            />
          </div>

          <Tabs value={statusTab} onValueChange={setStatusTab}>
            <TabsList>
              <TabsTrigger value="all">All ({invitations.length})</TabsTrigger>
              <TabsTrigger value="Shortlisting">Shortlisting</TabsTrigger>
              <TabsTrigger value="Selected">Selected</TabsTrigger>
              <TabsTrigger value="Declined">Declined</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={MailCheck}
            title="No invitations match your filter"
            description="When a client shortlists your profile for a project brief, it will appear here."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((inv) => (
              <InvitationCard key={inv.id} invitation={inv} />
            ))}
          </div>
        )}
      </div>
    </DeveloperAppShell>
  );
}
