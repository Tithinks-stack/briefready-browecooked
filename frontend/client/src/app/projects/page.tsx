"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FolderKanban, Plus, Search } from "lucide-react";
import { ClientAppShell } from "@/components/layout/ClientAppShell";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useClientStore } from "@/hooks/useClientStore";
import { ProjectStatus } from "@/types";

function ProjectsContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const { projects } = useClientStore();

  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState<"all" | ProjectStatus>("all");

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      const matchesStatus = statusFilter === "all" || p.status === statusFilter;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [projects, query, statusFilter]);

  return (
    <ClientAppShell
      title="Projects"
      subtitle="All client briefs, active specialist workspaces, and completed deliveries"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#929DB3]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by project title or category..."
              className="pl-10"
            />
          </div>

          <Button asChild>
            <Link href="/projects/new">
              <Plus className="h-4 w-4" />
              <span>Create Guided Brief</span>
            </Link>
          </Button>
        </div>

        <Tabs
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as "all" | ProjectStatus)}
        >
          <TabsList>
            <TabsTrigger value="all">All ({projects.length})</TabsTrigger>
            <TabsTrigger value="awaiting_approval">
              Awaiting Approval (
              {projects.filter((p) => p.status === "awaiting_approval").length})
            </TabsTrigger>
            <TabsTrigger value="in_progress">
              In Progress ({projects.filter((p) => p.status === "in_progress").length})
            </TabsTrigger>
            <TabsTrigger value="matching">
              Matching ({projects.filter((p) => p.status === "matching").length})
            </TabsTrigger>
            <TabsTrigger value="brief_analysis">
              Brief Analysis (
              {projects.filter((p) => p.status === "brief_analysis").length})
            </TabsTrigger>
            <TabsTrigger value="completed">
              Completed ({projects.filter((p) => p.status === "completed").length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {filtered.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No matching projects"
            description="Adjust your search query or start a new guided brief to generate AI requirement extraction and specialist matching."
            action={
              <Button asChild>
                <Link href="/projects/new">
                  <Plus className="h-4 w-4" />
                  <span>Create New Project</span>
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </div>
    </ClientAppShell>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={null}>
      <ProjectsContent />
    </Suspense>
  );
}
