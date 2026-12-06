"use client";

import React, { useState } from "react";
import { PlusCircle, Sparkles } from "lucide-react";
import { DeveloperAppShell } from "@/components/layout/DeveloperAppShell";
import { ScopeWatchCard } from "@/components/scope-watch/ScopeWatchCard";
import { PrototypeBanner } from "@/components/shared/PrototypeBanner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDeveloperStore } from "@/hooks/useDeveloperStore";
import { useMidnightToast } from "@/components/ui/toast";
import { ScopeClassification } from "@/types";

export default function ScopeWatchPage() {
  const {
    projects,
    scopeWatch,
    evaluateNewClientRequest,
    overrideScopeClassification,
    decideScopeChangeRequest,
  } = useDeveloperStore();
  const { notify } = useMidnightToast();

  const [filterClass, setFilterClass] = useState<"all" | ScopeClassification>("all");
  const [testProjectId, setTestProjectId] = useState(projects[0]?.id || "");
  const [newRequestInput, setNewRequestInput] = useState("");

  const itemsAddedSinceBrief = scopeWatch.filter((r) =>
    r.changeRequestStatus.startsWith("Accepted")
  ).length;
  const openChangeRequests = scopeWatch.filter(
    (r) => r.changeRequestStatus === "Pending Review"
  ).length;

  const filtered = scopeWatch.filter((rec) => {
    const effective = rec.leadOverrideClassification || rec.aiClassification;
    return filterClass === "all" || effective === filterClass;
  });

  const handleEvaluate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRequestInput.trim() || !testProjectId) return;
    const result = evaluateNewClientRequest(testProjectId, newRequestInput.trim());
    setNewRequestInput("");
    notify({
      title: `Classified as: ${result.aiClassification}`,
      description:
        result.aiClassification === "New / out of scope"
          ? "Change request created & Lead/Client notified."
          : "Matched against Confirmed brief quotes.",
      variant:
        result.aiClassification === "New / out of scope" ? "warning" : "success",
    });
  };

  return (
    <DeveloperAppShell
      title="Scope Watch & Change Requests"
      subtitle="Compare new client requests against Confirmed quotes — override AI suggestions with logged accountability"
    >
      <div className="space-y-6">
        {/* Scope Health Summary */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#929DB3]">
                Evaluated Requests
              </p>
              <p className="mt-1 text-2xl font-bold text-[#F4F6FC]">{scopeWatch.length}</p>
              <p className="mt-1 text-xs text-[#929DB3]">Checked against Confirmed quotes</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#929DB3]">
                Open Change Requests
              </p>
              <p className="mt-1 text-2xl font-bold text-[#FBBF24]">
                {openChangeRequests}
              </p>
              <p className="mt-1 text-xs text-[#929DB3]">
                Awaiting Lead &amp; Client decision
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#929DB3]">
                Items Added Since Original Brief
              </p>
              <p className="mt-1 text-2xl font-bold text-[#34D399]">
                {itemsAddedSinceBrief}
              </p>
              <p className="mt-1 text-xs text-[#929DB3]">
                Versioned explicitly into Brief v2
              </p>
            </CardContent>
          </Card>
        </div>

        <PrototypeBanner
          title="AI Scope Classification Suggestion"
          message="Scope Watch classifications are non-binding suggestions. As Project Lead, you can override any AI classification with an audit log entry, and accept or dismiss Change Requests."
        />

        {/* Simulate / Log Incoming Client Request */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#8B9CFF]" />
              <span>Check New Client Request Against Confirmed Scope</span>
            </CardTitle>
            <CardDescription>
              Log a new request from chat or meetings to classify it against Confirmed brief quotes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleEvaluate}
              className="grid gap-3 md:grid-cols-[240px_1fr_auto]"
            >
              <Select value={testProjectId} onValueChange={setTestProjectId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                value={newRequestInput}
                onChange={(e) => setNewRequestInput(e.target.value)}
                placeholder="e.g., Add Stripe billing portal or adjust ledger tooltip spacing..."
              />
              <Button type="submit" disabled={!newRequestInput.trim()}>
                <PlusCircle className="h-4 w-4" />
                <span>Classify Request</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        <Tabs
          value={filterClass}
          onValueChange={(v) => setFilterClass(v as "all" | ScopeClassification)}
        >
          <TabsList>
            <TabsTrigger value="all">All ({scopeWatch.length})</TabsTrigger>
            <TabsTrigger value="Within scope">Within scope</TabsTrigger>
            <TabsTrigger value="Clarification of existing item">
              Clarification of existing item
            </TabsTrigger>
            <TabsTrigger value="New / out of scope">New / out of scope</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="space-y-4">
          {filtered.map((rec) => (
            <ScopeWatchCard
              key={rec.id}
              record={rec}
              onOverride={(cls, reason) => {
                overrideScopeClassification(rec.id, cls, reason);
                notify({
                  title: "Classification override logged",
                  description: `Updated to "${cls}".`,
                  variant: "success",
                });
              }}
              onDecideChangeRequest={(decision, dismissReason) => {
                decideScopeChangeRequest(rec.id, decision, dismissReason);
                notify({
                  title:
                    decision === "accept"
                      ? "Change Request Accepted → Brief v2.0"
                      : "Change Request Dismissed",
                  description:
                    decision === "accept"
                      ? "Added as new Confirmed item in updated brief version."
                      : "Dismissal reason logged in scope history.",
                  variant: decision === "accept" ? "success" : "warning",
                });
              }}
            />
          ))}
        </div>
      </div>
    </DeveloperAppShell>
  );
}
