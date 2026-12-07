"use client";

import React, { Suspense } from "react";
import { WorkspaceMessagesView } from "@/components/messages/WorkspaceMessagesView";

export default function FreelancerMessagesPage() {
  return (
    <Suspense fallback={null}>
      <WorkspaceMessagesView forceRole="freelancer" />
    </Suspense>
  );
}
