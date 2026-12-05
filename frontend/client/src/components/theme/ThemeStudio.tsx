"use client";

import React, { useEffect, useState } from "react";
import { Check, Eye, Moon, Palette, RotateCcw, Sparkles, Sun } from "lucide-react";
import {
  ACCENT_PRESETS,
  BRIEFREADY_THEMES,
  getDefaultPreferencesForTheme,
  getThemeById,
  resolveThemeVariables,
  ThemeId,
  UserThemePreferences,
} from "@/lib/themes";
import { useBriefReadyTheme } from "@/components/theme/ThemeProvider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useMidnightToast } from "@/components/ui/toast";

export function ThemeStudio({ onApplied }: { onApplied?: () => void }) {
  const {
    preferences,
    setThemePreferences,
    setPreviewPreferences,
    resetThemeToDefault,
  } = useBriefReadyTheme();
  const { notify } = useMidnightToast();

  const [draft, setDraft] = useState<UserThemePreferences>(preferences);
  const [liveCanvasPreview, setLiveCanvasPreview] = useState(false);

  useEffect(() => {
    setDraft(preferences);
  }, [preferences]);

  // Apply live canvas preview when toggled on; clean up on unmount
  useEffect(() => {
    if (liveCanvasPreview) {
      setPreviewPreferences(draft);
    } else {
      setPreviewPreferences(null);
    }
    return () => setPreviewPreferences(null);
  }, [draft, liveCanvasPreview, setPreviewPreferences]);

  const draftTheme = getThemeById(draft.themeId);
  const previewVars = resolveThemeVariables(draft);

  const handleSelectThemeCard = (id: ThemeId) => {
    const def = getThemeById(id);
    setDraft({
      themeId: id,
      mode: def.defaultMode,
      accentOverride: null,
      glassTransparency: def.cardAlphaDefault,
      bgIntensity: 1,
      glowLevel: id === "obsidian-neon" ? "strong" : "subtle",
    });
  };

  const handleApply = () => {
    setThemePreferences(draft);
    setLiveCanvasPreview(false);
    notify({
      title: `Applied ${draftTheme.name}`,
      description: "Saved to your personal user preferences.",
      variant: "success",
    });
    onApplied?.();
  };

  const handleReset = () => {
    resetThemeToDefault();
    setDraft(getDefaultPreferencesForTheme(draft.themeId));
    setLiveCanvasPreview(false);
    notify({ title: "Reset to theme default", variant: "success" });
  };

  return (
    <div className="space-y-6">
      {/* Theme Swatch Grid */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--br-text)] flex items-center gap-2">
              <Palette className="h-4 w-4 text-[var(--br-accent)]" />
              <span>Glassmorphism Themes (8 Presets)</span>
            </h3>
            <p className="text-xs text-[var(--br-muted)]">
              Preferences are stored independently per user account.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={liveCanvasPreview ? "default" : "glass"}
              onClick={() => setLiveCanvasPreview((v) => !v)}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{liveCanvasPreview ? "Previewing Full App" : "Live App Preview"}</span>
            </Button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {BRIEFREADY_THEMES.map((theme) => {
            const selected = draft.themeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => handleSelectThemeCard(theme.id)}
                className={cn(
                  "group relative rounded-2xl border p-3 text-left transition-all",
                  selected
                    ? "border-[var(--br-accent)] ring-2 ring-[var(--br-accent)]/35 bg-white/[0.08]"
                    : "border-[var(--br-border)] bg-[var(--br-card-bg)] hover:border-white/25"
                )}
              >
                <div
                  className="mb-2.5 h-16 w-full rounded-xl border border-white/15 relative overflow-hidden"
                  style={{ background: theme.swatchGradient }}
                >
                  <div className="absolute inset-x-2.5 bottom-2 flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-8 rounded-full"
                      style={{ backgroundColor: theme.primaryAccent }}
                    />
                    <span
                      className="h-2.5 w-4 rounded-full"
                      style={{ backgroundColor: theme.secondaryAccent }}
                    />
                  </div>
                  {selected && (
                    <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#080D1A] shadow">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs font-semibold text-[var(--br-text)]">
                    {theme.name}
                  </p>
                  <span className="text-[10px] uppercase text-[var(--br-muted)]">
                    {theme.defaultMode}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--br-muted)]">
                  {theme.tagline}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls + Live Preview Card */}
      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        {/* Fine-Tuning Controls */}
        <div className="space-y-4 rounded-2xl border border-[var(--br-border)] bg-[var(--br-card-bg)] p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--br-muted)]">
            Appearance Controls
          </p>

          {/* Dark / Light Variant */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[var(--br-text)]">
              Surface Variant
            </span>
            <div className="inline-flex rounded-xl border border-[var(--br-border)] bg-[var(--br-surface)] p-1">
              <button
                type="button"
                onClick={() => setDraft((d) => ({ ...d, mode: "dark" }))}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors",
                  draft.mode === "dark"
                    ? "bg-[var(--br-accent)] text-[#080D1A]"
                    : "text-[var(--br-muted)]"
                )}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </button>
              <button
                type="button"
                onClick={() => setDraft((d) => ({ ...d, mode: "light" }))}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors",
                  draft.mode === "light"
                    ? "bg-[var(--br-accent)] text-white"
                    : "text-[var(--br-muted)]"
                )}
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </button>
            </div>
          </div>

          {/* Accent Color */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--br-text)]">Accent Color</span>
              <button
                type="button"
                onClick={() => setDraft((d) => ({ ...d, accentOverride: null }))}
                className="text-[11px] text-[var(--br-accent)] hover:underline"
              >
                Use preset ({draftTheme.primaryAccent})
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_PRESETS.map((hex) => {
                const active = (draft.accentOverride || draftTheme.primaryAccent) === hex;
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select accent ${hex}`}
                    onClick={() => setDraft((d) => ({ ...d, accentOverride: hex }))}
                    className={cn(
                      "h-7 w-7 rounded-full border-2 transition-transform",
                      active ? "scale-110 border-white shadow-md" : "border-transparent opacity-80"
                    )}
                    style={{ backgroundColor: hex }}
                  />
                );
              })}
              <input
                type="color"
                aria-label="Custom accent color"
                value={draft.accentOverride || draftTheme.primaryAccent}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, accentOverride: e.target.value }))
                }
                className="h-7 w-9 cursor-pointer rounded-md border border-[var(--br-border)] bg-transparent"
              />
            </div>
          </div>

          {/* Glass Transparency */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--br-text)]">
                Glass Card Opacity
              </span>
              <span className="text-[var(--br-muted)]">
                {Math.round(draft.glassTransparency * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.03}
              max={0.18}
              step={0.01}
              value={draft.glassTransparency}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  glassTransparency: parseFloat(e.target.value),
                }))
              }
              className="w-full accent-[var(--br-accent)]"
            />
          </div>

          {/* Background Lighting Intensity */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--br-text)]">
                Background Ambient Intensity
              </span>
              <span className="text-[var(--br-muted)]">
                {draft.bgIntensity.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1.5}
              step={0.1}
              value={draft.bgIntensity}
              onChange={(e) =>
                setDraft((d) => ({ ...d, bgIntensity: parseFloat(e.target.value) }))
              }
              className="w-full accent-[var(--br-accent)]"
            />
          </div>

          {/* Glow Strength */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[var(--br-text)]">
              Glow &amp; Elevation
            </span>
            <div className="inline-flex rounded-xl border border-[var(--br-border)] bg-[var(--br-surface)] p-1">
              {(["subtle", "strong"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, glowLevel: g }))}
                  className={cn(
                    "rounded-lg px-3 py-1 text-xs font-medium capitalize transition-colors",
                    draft.glowLevel === g
                      ? "bg-[var(--br-accent)] text-[#080D1A]"
                      : "text-[var(--br-muted)]"
                  )}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Live Preview Panel */}
        <div
          className="rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all"
          style={{
            backgroundColor: previewVars["--br-bg"],
            backgroundImage: previewVars["--br-gradient"],
            borderColor: previewVars["--br-border"],
            color: previewVars["--br-text"],
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <Badge
              style={{
                borderColor: previewVars["--br-border"],
                backgroundColor: previewVars["--br-accent-soft"],
                color: previewVars["--br-accent"],
              }}
            >
              <Sparkles className="h-3 w-3" />
              <span>Preview: {draftTheme.name}</span>
            </Badge>
            <span className="text-[11px]" style={{ color: previewVars["--br-muted"] }}>
              {draft.mode.toUpperCase()}
            </span>
          </div>

          <div className="grid grid-cols-[64px_1fr] gap-3">
            {/* Mini Sidebar */}
            <div
              className="rounded-xl border p-2 space-y-2"
              style={{
                backgroundColor: previewVars["--br-sidebar"],
                borderColor: previewVars["--br-border"],
              }}
            >
              <div
                className="h-4 w-full rounded-md"
                style={{ backgroundColor: previewVars["--br-accent"] }}
              />
              <div
                className="h-2.5 w-3/4 rounded-md opacity-40"
                style={{ backgroundColor: previewVars["--br-muted"] }}
              />
              <div
                className="h-2.5 w-5/6 rounded-md opacity-40"
                style={{ backgroundColor: previewVars["--br-muted"] }}
              />
            </div>

            {/* Mini Glass Widgets */}
            <div className="space-y-2.5">
              <div
                className="rounded-xl border p-3 backdrop-blur-xl"
                style={{
                  backgroundColor: previewVars["--br-card-bg"],
                  borderColor: previewVars["--br-border"],
                  boxShadow: previewVars["--br-shadow"],
                }}
              >
                <p className="text-xs font-semibold">Project Momentum</p>
                <div className="mt-2 flex items-end gap-1.5 h-10">
                  {[42, 68, 55, 84, 76, 94].map((h, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-t-md"
                      style={{
                        height: `${h}%`,
                        background:
                          i % 2 === 0
                            ? previewVars["--br-chart-1"]
                            : previewVars["--br-chart-2"],
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div
                  className="rounded-xl border p-2.5"
                  style={{
                    backgroundColor: previewVars["--br-card-bg"],
                    borderColor: previewVars["--br-border"],
                  }}
                >
                  <p className="text-[10px]" style={{ color: previewVars["--br-muted"] }}>
                    Clarity
                  </p>
                  <p className="text-sm font-bold" style={{ color: previewVars["--br-chart-3"] }}>
                    92%
                  </p>
                </div>
                <div
                  className="rounded-xl border p-2.5"
                  style={{
                    backgroundColor: previewVars["--br-card-bg"],
                    borderColor: previewVars["--br-border"],
                  }}
                >
                  <p className="text-[10px]" style={{ color: previewVars["--br-muted"] }}>
                    Active
                  </p>
                  <p className="text-sm font-bold" style={{ color: previewVars["--br-accent"] }}>
                    4 Phases
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button type="button" size="sm" variant="ghost" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Default</span>
            </Button>
            <Button type="button" size="sm" onClick={handleApply}>
              <Check className="h-3.5 w-3.5" />
              <span>Apply &amp; Save Theme</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
