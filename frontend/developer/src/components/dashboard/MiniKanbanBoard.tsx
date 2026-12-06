"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

const INITIAL_TASKS: KanbanTaskItem[] = [];

export function MiniKanbanBoard({ storageKey }: { storageKey: string }) {
  const [tasks, setTasks] = useState<KanbanTaskItem[]>(INITIAL_TASKS);
  const [loadedKey, setLoadedKey] = useState("");
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");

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

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: KanbanTaskItem = {
      id: `kt-${Date.now()}`,
      title: newTitle.trim(),
      project: "Workspace",
      dueDate: new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit" }),
      priority: "Medium",
      assignee: "Me",
      column: "todo",
    };
    setTasks((prev) => [item, ...prev]);
    setNewTitle("");
  };

  const removeTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  return (
    <div className="space-y-3">
      <form onSubmit={handleAddTask} className="flex items-center gap-2">
        <Input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add a sprint task to To Do..."
          className="h-9 flex-1 text-xs"
        />
        <Button type="submit" size="sm" className="h-9" disabled={!newTitle.trim()}>
          <Plus className="h-3.5 w-3.5" />
          <span>Add Task</span>
        </Button>
      </form>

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
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => cycleNext(task)}
                        title="Advance column"
                        aria-label={`Move ${task.title} to next stage`}
                        className="rounded-md p-1 text-[var(--br-muted)] hover:bg-[var(--br-accent-soft)] hover:text-[var(--br-accent)]"
                      >
                        <ArrowRight className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTask(task.id)}
                        title="Delete task"
                        aria-label={`Delete ${task.title}`}
                        className="rounded-md p-1 text-[var(--br-muted)] hover:bg-[#FB7185]/15 hover:text-[#FB7185]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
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
    </div>
  );
}
