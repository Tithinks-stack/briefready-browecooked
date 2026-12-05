import React from "react";
import { Badge } from "@/components/ui/badge";
import { MilestoneStatus, ProjectStatus } from "@/types";
import {
  CheckCircle2,
  Clock,
  Eye,
  FolderKanban,
  Sparkles,
  Users,
  CircleHelp,
} from "lucide-react";

const PROJECT_STATUS_MAP: Record<
  ProjectStatus,
  {
    label: string;
    variant: "default" | "violet" | "warning" | "success" | "secondary";
    icon: React.ElementType;
  }
> = {
  brief_analysis: {
    label: "AI Brief Analysis",
    variant: "violet",
    icon: Sparkles,
  },
  clarification_needed: {
    label: "Clarification Needed",
    variant: "warning",
    icon: CircleHelp,
  },
  matching: {
    label: "Specialist Shortlist",
    variant: "default",
    icon: Users,
  },
  in_progress: {
    label: "In Progress",
    variant: "default",
    icon: FolderKanban,
  },
  awaiting_approval: {
    label: "Awaiting Approval",
    variant: "warning",
    icon: Eye,
  },
  completed: {
    label: "Completed",
    variant: "success",
    icon: CheckCircle2,
  },
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const cfg = PROJECT_STATUS_MAP[status];
  const Icon = cfg.icon;
  return (
    <Badge variant={cfg.variant}>
      <Icon className="h-3 w-3" strokeWidth={2} />
      <span>{cfg.label}</span>
    </Badge>
  );
}

export function MilestoneStatusBadge({ status }: { status: MilestoneStatus }) {
  if (status === "Approved") {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
        <span>Approved</span>
      </Badge>
    );
  }
  if (status === "In Review") {
    return (
      <Badge variant="warning">
        <Eye className="h-3 w-3" strokeWidth={2} />
        <span>In Review</span>
      </Badge>
    );
  }
  if (status === "In Progress") {
    return (
      <Badge variant="default">
        <Clock className="h-3 w-3" strokeWidth={2} />
        <span>In Progress</span>
      </Badge>
    );
  }
  return (
    <Badge variant="secondary">
      <Clock className="h-3 w-3" strokeWidth={2} />
      <span>Not Started</span>
    </Badge>
  );
}

export function AnnotationStatusBadge({
  status,
}: {
  status: import("@/types").AnnotationStatus;
}) {
  if (status === "Resolved") {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
        <span>Resolved</span>
      </Badge>
    );
  }
  if (status === "Accepted") {
    return (
      <Badge variant="default">
        <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
        <span>Accepted</span>
      </Badge>
    );
  }
  if (status === "Interpreted") {
    return (
      <Badge variant="violet">
        <Sparkles className="h-3 w-3" strokeWidth={2} />
        <span>Interpreted</span>
      </Badge>
    );
  }
  return (
    <Badge variant="warning">
      <Clock className="h-3 w-3" strokeWidth={2} />
      <span>Open</span>
    </Badge>
  );
}
