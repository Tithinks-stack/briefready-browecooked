"use client";

import React, { Suspense } from "react";
import { WorkspaceMessagesView } from "@/components/messages/WorkspaceMessagesView";

export default function MessagesPage() {
  return (
    <Suspense fallback={null}>
      <WorkspaceMessagesView />
    </Suspense>
  );
}
