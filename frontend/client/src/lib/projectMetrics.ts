import { Project } from "@/types";

export function computeProjectLiveProgress(project: Project): number {
  if (project.status === "completed") return 100;

  const milestones = project.milestones || [];
  let milestoneAvg = 0;
  if (milestones.length > 0) {
    const sum = milestones.reduce(
      (acc, m) => acc + (m.status === "Approved" ? 100 : m.progress || 0),
      0
    );
    milestoneAvg = Math.round(sum / milestones.length);
  }

  const loggedPct =
    project.freelancerProgress !== undefined ? project.freelancerProgress : 0;

  return Math.max(loggedPct, milestoneAvg);
}

export function computeTotalLoggedHours(project: Project): number {
  return (project.progressUpdates || []).reduce(
    (sum, u) => sum + (u.hoursSpent || 0),
    0
  );
}

export function buildSharedProgressTrend(projects: Project[]): {
  week: string;
  progress: number;
  hours: number;
}[] {
  const allUpdates = projects
    .flatMap((p) =>
      (p.progressUpdates || []).map((u) => ({
        ...u,
        projectTitle: p.title,
      }))
    )
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

  if (allUpdates.length > 0) {
    return allUpdates.slice(-8).map((u, idx) => ({
      week: `${new Date(u.createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })} #${idx + 1}`,
      progress: u.progressPercent,
      hours: u.hoursSpent || 0,
    }));
  }

  return projects.slice(0, 6).map((p, idx) => ({
    week: p.title.split(" ")[0] || `P${idx + 1}`,
    progress: computeProjectLiveProgress(p),
    hours: computeTotalLoggedHours(p),
  }));
}
