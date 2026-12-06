import React from "react";
import { FreelancerMatchingView } from "@/components/freelancers/FreelancerMatchingView";

export default async function ProjectMatchingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <FreelancerMatchingView projectId={id} />;
}
