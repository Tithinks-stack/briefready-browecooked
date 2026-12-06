"use client";

import React, { useState } from "react";
import { FolderKanban, Search } from "lucide-react";
import { DeveloperAppShell } from "@/components/layout/DeveloperAppShell";
import { SpecialistProjectCard } from "@/components/projects/SpecialistProjectCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Input } from "@/components/ui/input";
import { useDeveloperStore } from "@/hooks/useDeveloperStore";

export default function DeveloperProjectsPage() {
  const { projects } = useDeveloperStore();
  const [query, setQuery] = useState("");

  const filtered = projects.filter((p) => {
    const q = query.trim().toLowerCase();
    return (
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.clientName.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  return (
    <DeveloperAppShell
      title="Active Projects"
      subtitle="Accepted engagements where you serve as Lead Specialist"
    >
      <div className="space-y-6">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#929DB3]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search active projects or clients..."
            className="pl-10"
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No matching active projects"
            description="Accept a selected proposal from My Proposals to initialize a project workspace."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((p) => (
              <SpecialistProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </div>
    </DeveloperAppShell>
  );
}
