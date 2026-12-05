import React from "react";
import { Badge } from "@/components/ui/badge";
import {
  AnnotationStatus,
  MilestoneStatus,
  ProposalStatus,
  ScopeClassification,
} from "@/types";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  HelpCircle,
  Send,
  XCircle,
} from "lucide-react";

export function MilestoneStatusBadge({ status }: { status: MilestoneStatus }) {
  if (status === "Approved") {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" />
        <span>Approved</span>
      </Badge>
    );
  }
  if (status === "In review") {
    return (
      <Badge variant="warning">
        <Eye className="h-3 w-3" />
        <span>In review</span>
      </Badge>
    );
  }
  if (status === "In progress") {
    return (
      <Badge variant="default">
        <Clock className="h-3 w-3" />
        <span>In progress</span>
      </Badge>
    );
  }
  return (
    <Badge variant="secondary">
      <Clock className="h-3 w-3" />
      <span>Not started</span>
    </Badge>
  );
}

export function ProposalStatusBadge({ status }: { status: ProposalStatus }) {
  if (status === "Selected") {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" />
        <span>Selected</span>
      </Badge>
    );
  }
  if (status === "Submitted") {
    return (
      <Badge variant="default">
        <Send className="h-3 w-3" />
        <span>Submitted</span>
      </Badge>
    );
  }
  if (status === "Declined") {
    return (
      <Badge variant="destructive">
        <XCircle className="h-3 w-3" />
        <span>Declined</span>
      </Badge>
    );
  }
  if (status === "Withdrawn") {
    return (
      <Badge variant="secondary">
        <XCircle className="h-3 w-3" />
        <span>Withdrawn</span>
      </Badge>
    );
  }
  return (
    <Badge variant="violet">
      <FileEdit className="h-3 w-3" />
      <span>Draft</span>
    </Badge>
  );
}

export function AnnotationStatusBadge({ status }: { status: AnnotationStatus }) {
  if (status === "Resolved") return <Badge variant="success">Resolved</Badge>;
  if (status === "Accepted") return <Badge variant="default">Accepted</Badge>;
  if (status === "Interpreted") return <Badge variant="violet">Interpreted</Badge>;
  return <Badge variant="warning">Open</Badge>;
}

export function ScopeClassificationBadge({
  classification,
}: {
  classification: ScopeClassification;
}) {
  if (classification === "Within scope") {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" />
        <span>Within scope</span>
      </Badge>
    );
  }
  if (classification === "Clarification of existing item") {
    return (
      <Badge variant="default">
        <HelpCircle className="h-3 w-3" />
        <span>Clarification of existing item</span>
      </Badge>
    );
  }
  return (
    <Badge variant="warning">
      <AlertTriangle className="h-3 w-3" />
      <span>New / out of scope</span>
    </Badge>
  );
}
