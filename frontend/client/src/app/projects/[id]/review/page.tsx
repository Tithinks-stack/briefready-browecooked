import React from "react";
import { VisualReviewView } from "@/components/annotations/VisualReviewView";

export default async function ProjectVisualReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <VisualReviewView projectId={id} />;
}
