"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, CalendarDays } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn, getInitials } from "@/lib/utils";

export type KanbanColumnId = "todo" | "in_progress" | "in_review" | "completed";

export interface KanbanTaskItem {
  id: string;
  title: string;
  project: string;
  dueDate: string;
  priority: "High" | "Medium" | "Low";
  assignee: string;
  column: KanbanColumnId;
}

const COLUMNS: { id: KanbanColumnId; label: string; dotColor: string }[] = [
  { id: "todo", label: "To Do", dotColor: "var(--br-muted)" },
  { id: "in_progress", label: "In Progress", dotColor: "var(--br-accent)" },
  { id: "in_review", label: "In Review", dotColor: "#FBBF24" },
  { id: "completed", label: "Completed", dotColor: "#34D399" },
];

const INITIAL_TASKS: KanbanTaskItem[] = [
  {
    id: "kt-1",
    title: "Wire SLA urgent pill scroll",
    project: "Northstar v2",
    dueDate: "Dec 06",
    priority: "High",
    assignee: "Marcus L.",
    column: "in_review",
  },
  {
    id: "kt-2",
    title: "EUR/USD chart hover tooltip",
    project: "Northstar v2",
    dueDate: "Dec 07",
    priority: "High",
    assignee: "Elena R.",
    column: "in_progress",
  },
  {
    id: "kt-3",
    title: "Okta SAML metadata check",
    project: "HelioHealth",
    dueDate: "Dec 09",
    priority: "Medium",
    assignee: "Marcus L.",
    column: "todo",
  },
  {
    id: "kt-4",
    title: "CSV audit stream schema",
    project: "Northstar v2",
    dueDate: "Dec 12",
    priority: "Low",
    assignee: "Tariq M.",
    column: "todo",
  },
  {
    id: "kt-5",
    title: "Ledger filter contrast QA",
    project: "Northstar v2",
    dueDate: "Dec 04",
    priority: "Medium",
    assignee: "Sofia C.",
    column: "completed",
  },
];

export function MiniKanbanBoard({ storageKey }: { storageKey: string }) {
  const [tasks, setTasks] = useState<KanbanTaskItem[]>(INITIAL_TASKS);
  const [loadedKey, setLoadedKey] = useState("");
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) setTasks(JSON.parse(saved));
      else setTasks(INITIAL_TASKS);
    } catch {
      setTasks(INITIAL_TASKS);
    } finally {
      setLoadedKey(storageKey);
    }
  }, [storageKey]);

  useEffect(() => {
    if (loadedKey !== storageKey) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(tasks));
    } catch {
      // ignore
    }
  }, [tasks, storageKey, loadedKey]);

  const moveTask = (taskId: string, nextColumn: KanbanColumnId) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, column: nextColumn } : t))
    );
  };

  const cycleNext = (task: KanbanTaskItem) => {
    const order: KanbanColumnId[] = ["todo", "in_progress", "in_review", "completed"];
    const next = order[(order.indexOf(task.column) + 1) % order.length];
    moveTask(task.id, next);
  };

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => t.column === col.id);
        return (
          <div
            key={col.id}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragTaskId) {
                moveTask(dragTaskId, col.id);
                setDragTaskId(null);
              }
            }}
            style={{
              borderColor: "var(--br-border)",
              backgroundColor: "var(--br-surface)",
            }}
            className="rounded-xl border p-3 space-y-2.5 min-h-[170px]"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--br-text)]">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: col.dotColor }}
                />
                {col.label}
              </span>
              <span className="text-[11px] text-[var(--br-muted)]">
                {colTasks.length}
              </span>
            </div>

            <div className="space-y-2">
              {colTasks.map((task) => (
                <div
                  key={task.id}
                  draggable
                  onDragStart={() => setDragTaskId(task.id)}
                  style={{
                    borderColor: "var(--br-border)",
                    backgroundColor: "var(--br-card-bg)",
                  }}
                  className="rounded-xl border p-2.5 text-xs space-y-2 cursor-grab active:cursor-grabbing hover:border-[var(--br-accent)] transition-colors"
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <p className="font-semibold text-[var(--br-text)] leading-snug">
                      {task.title}
                    </p>
                    <button
                      type="button"
                      onClick={() => cycleNext(task)}
                      title="Advance column"
                      aria-label={`Move ${task.title} to next stage`}
                      className="rounded-md p-1 text-[var(--br-muted)] hover:bg-[var(--br-accent-soft)] hover:text-[var(--br-accent)] shrink-0"
                    >
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-1 text-[10px] text-[var(--br-muted)]">
                    <span className="truncate">{task.project}</span>
                    <Badge
                      variant={
                        task.priority === "High"
                          ? "destructive"
                          : task.priority === "Medium"
                            ? "warning"
                            : "secondary"
                      }
                      className="px-1.5 py-0 text-[9px]"
                    >
                      {task.priority}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-[var(--br-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3" />
                      {task.dueDate}
                    </span>
                    <span
                      className={cn(
                        "inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--br-accent-soft)] text-[9px] font-bold text-[var(--br-text)]"
                      )}
                      title={task.assignee}
                    >
                      {getInitials(task.assignee)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
