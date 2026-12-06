"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Calendar, GripVertical, Pin, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  fetchWorkspaceNotesFromSupabase,
  syncWorkspaceNotesToSupabase,
} from "@/services/mvpPersistenceService";

export type NoteColor = "amber" | "lavender" | "mint" | "rose" | "sky";
export type NoteStyle = "pastel" | "glass" | "paper";

export interface StickyNoteItem {
  id: string;
  text: string;
  color: NoteColor;
  style: NoteStyle;
  pinned: boolean;
  reminderDate?: string;
  rotation: number;
}

const NOTE_PALETTES: Record<
  NoteColor,
  { pastel: string; glass: string; paper: string; dot: string }
> = {
  amber: {
    pastel: "bg-[#FEF3C7] text-[#1E1B18] border-[#F59E0B]/40",
    glass: "bg-[#FBBF24]/15 text-[var(--br-text)] border-[#FBBF24]/40 backdrop-blur-xl",
    paper: "bg-[#FFFBEB] text-[#292524] border-[#D97706]/30",
    dot: "#FBBF24",
  },
  lavender: {
    pastel: "bg-[#EDE9FE] text-[#1E1B4B] border-[#8B5CF6]/40",
    glass: "bg-[#A78BFA]/18 text-[var(--br-text)] border-[#A78BFA]/45 backdrop-blur-xl",
    paper: "bg-[#F5F3FF] text-[#1E1B4B] border-[#7C3AED]/30",
    dot: "#A78BFA",
  },
  mint: {
    pastel: "bg-[#D1FAE5] text-[#064E3B] border-[#10B981]/40",
    glass: "bg-[#34D399]/16 text-[var(--br-text)] border-[#34D399]/40 backdrop-blur-xl",
    paper: "bg-[#ECFDF5] text-[#064E3B] border-[#059669]/30",
    dot: "#34D399",
  },
  rose: {
    pastel: "bg-[#FFE4E6] text-[#4C0519] border-[#F43F5E]/40",
    glass: "bg-[#FB7185]/16 text-[var(--br-text)] border-[#FB7185]/40 backdrop-blur-xl",
    paper: "bg-[#FFF1F2] text-[#4C0519] border-[#E11D48]/30",
    dot: "#FB7185",
  },
  sky: {
    pastel: "bg-[#E0F2FE] text-[#0C4A6E] border-[#0EA5E9]/40",
    glass: "bg-[#38BDF8]/16 text-[var(--br-text)] border-[#38BDF8]/40 backdrop-blur-xl",
    paper: "bg-[#F0F9FF] text-[#0C4A6E] border-[#0284C7]/30",
    dot: "#38BDF8",
  },
};

const EMPTY_NOTES: StickyNoteItem[] = [];

export function StickyNotesBoard({
  storageKey,
  userId,
  initialNotes = EMPTY_NOTES,
}: {
  storageKey: string;
  userId?: string;
  initialNotes?: StickyNoteItem[];
}) {
  const [notes, setNotes] = useState<StickyNoteItem[]>(initialNotes);
  const [loadedKey, setLoadedKey] = useState("");
  const [newText, setNewText] = useState("");
  const [newColor, setNewColor] = useState<NoteColor>("amber");
  const [newStyle, setNewStyle] = useState<NoteStyle>("pastel");
  const [newReminder, setNewReminder] = useState("");
  const [draggedId, setDraggedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadNotes() {
      try {
        if (userId) {
          const remote = await fetchWorkspaceNotesFromSupabase(userId);
          if (active && remote) {
            setNotes(
              remote.map((r) => ({
                id: String(r.id),
                text: String(r.text || ""),
                color: (r.color as NoteColor) || "lavender",
                style: (r.style as NoteStyle) || "pastel",
                pinned: Boolean(r.pinned),
                reminderDate: (r.reminder_date as string | null) || undefined,
                rotation: Number(r.rotation ?? 0),
              }))
            );
            setLoadedKey(storageKey);
            return;
          }
        }
        const saved = window.localStorage.getItem(storageKey);
        if (active) {
          if (saved) {
            setNotes(JSON.parse(saved));
          } else {
            setNotes(initialNotes);
          }
        }
      } catch {
        if (active) setNotes(initialNotes);
      } finally {
        if (active) setLoadedKey(storageKey);
      }
    }

    void loadNotes();
    return () => {
      active = false;
    };
  }, [storageKey, userId, initialNotes]);

  useEffect(() => {
    if (loadedKey !== storageKey) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(notes));
    } catch {
      // ignore
    }
    if (userId) {
      void syncWorkspaceNotesToSupabase(userId, notes);
    }
  }, [notes, storageKey, loadedKey, userId]);

  const sortedNotes = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned));

  const addNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;
    const rotations = [-1.5, 1.2, -0.8, 1.4, 0.6];
    const item: StickyNoteItem = {
      id: `note-${Date.now()}`,
      text: newText.trim(),
      color: newColor,
      style: newStyle,
      pinned: false,
      reminderDate: newReminder || undefined,
      rotation: rotations[notes.length % rotations.length],
    };
    setNotes((prev) => [item, ...prev]);
    setNewText("");
    setNewReminder("");
  };

  const handleDropOn = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    setNotes((prev) => {
      const fromIdx = prev.findIndex((n) => n.id === draggedId);
      const toIdx = prev.findIndex((n) => n.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
    setDraggedId(null);
  };

  return (
    <div className="space-y-4">
      {/* Compact Creator Bar */}
      <form onSubmit={addNote} className="flex flex-wrap items-center gap-2">
        <Input
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Jot a quick sticky note..."
          className="h-9 flex-1 min-w-[180px] text-xs"
        />
        <div className="flex items-center gap-1 rounded-xl border border-[var(--br-border)] bg-[var(--br-surface)] px-2 py-1">
          {(Object.keys(NOTE_PALETTES) as NoteColor[]).map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Select ${c} note color`}
              onClick={() => setNewColor(c)}
              className={cn(
                "h-4 w-4 rounded-full transition-transform",
                newColor === c ? "scale-125 ring-2 ring-white" : "opacity-75"
              )}
              style={{ backgroundColor: NOTE_PALETTES[c].dot }}
            />
          ))}
        </div>
        <select
          aria-label="Sticky note surface style"
          value={newStyle}
          onChange={(e) => setNewStyle(e.target.value as NoteStyle)}
          className="h-9 rounded-xl border border-[var(--br-border)] bg-[var(--br-surface)] px-2.5 text-xs text-[var(--br-text)]"
        >
          <option value="pastel">Pastel</option>
          <option value="glass">Glass</option>
          <option value="paper">Paper</option>
        </select>
        <Input
          type="date"
          aria-label="Optional reminder date"
          value={newReminder}
          onChange={(e) => setNewReminder(e.target.value)}
          className="h-9 w-36 text-xs"
        />
        <Button type="submit" size="sm" className="h-9" disabled={!newText.trim()}>
          <Plus className="h-3.5 w-3.5" />
          <span>Pin Note</span>
        </Button>
      </form>

      {/* Floating Sticky Notes Grid */}
      {sortedNotes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--br-border)] bg-[var(--br-surface)] px-4 py-6 text-center text-xs text-[var(--br-muted)]">
          No notes yet. Add a quick reminder above to pin it to your workspace.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
        {sortedNotes.map((note) => {
          const themeClass = NOTE_PALETTES[note.color][note.style];
          return (
            <motion.div
              key={note.id}
              layout
              draggable
              onDragStart={() => setDraggedId(note.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropOn(note.id)}
              whileHover={{ scale: 1.02, rotate: 0 }}
              style={{ transform: `rotate(${note.rotation}deg)` }}
              className={cn(
                "group relative rounded-2xl border p-3.5 shadow-[0_12px_26px_rgba(2,6,23,0.22)] transition-shadow cursor-grab active:cursor-grabbing",
                themeClass
              )}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 opacity-65">
                  <GripVertical className="h-3.5 w-3.5" />
                  {note.pinned && (
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      Pinned
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Cycle note color"
                    onClick={() => {
                      const colors = Object.keys(NOTE_PALETTES) as NoteColor[];
                      const nextColor =
                        colors[(colors.indexOf(note.color) + 1) % colors.length];
                      setNotes((prev) =>
                        prev.map((n) =>
                          n.id === note.id ? { ...n, color: nextColor } : n
                        )
                      );
                    }}
                    className="h-4 w-4 rounded-full border border-black/20"
                    style={{ backgroundColor: NOTE_PALETTES[note.color].dot }}
                  />
                  <button
                    type="button"
                    aria-label={note.pinned ? "Unpin note" : "Pin note"}
                    onClick={() =>
                      setNotes((prev) =>
                        prev.map((n) =>
                          n.id === note.id ? { ...n, pinned: !n.pinned } : n
                        )
                      )
                    }
                    className={cn(
                      "rounded-md p-1 transition-colors hover:bg-black/10",
                      note.pinned ? "opacity-100" : "opacity-55"
                    )}
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete note"
                    onClick={() =>
                      setNotes((prev) => prev.filter((n) => n.id !== note.id))
                    }
                    className="rounded-md p-1 opacity-55 transition-colors hover:bg-black/10 hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <textarea
                value={note.text}
                onChange={(e) =>
                  setNotes((prev) =>
                    prev.map((n) =>
                      n.id === note.id ? { ...n, text: e.target.value } : n
                    )
                  )
                }
                rows={2}
                aria-label="Sticky note text"
                className="w-full resize-none bg-transparent text-xs sm:text-sm font-medium leading-snug focus:outline-none"
              />

              {note.reminderDate && (
                <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold opacity-75">
                  <Calendar className="h-3 w-3" />
                  <span>{note.reminderDate}</span>
                </div>
              )}
            </motion.div>
          );
        })}
        </div>
      )}
    </div>
  );
}
