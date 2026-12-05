import React from "react";
import { BriefAnalysisView } from "@/components/brief/BriefAnalysisView";

export default async function ProjectBriefPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BriefAnalysisView projectId={id} />;
}
