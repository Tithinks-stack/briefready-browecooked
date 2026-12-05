import React from "react";
import { ClarificationsView } from "@/components/brief/ClarificationsView";

export default async function ProjectClarificationsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ClarificationsView projectId={id} />;
}
