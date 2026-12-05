"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  BRIEFREADY_THEMES,
  getDefaultPreferencesForTheme,
  getThemeById,
  resolveThemeVariables,
  ThemeId,
  UserThemePreferences,
} from "@/lib/themes";
import { useClientStore } from "@/hooks/useClientStore";

interface ThemeContextValue {
  preferences: UserThemePreferences;
  previewPreferences: UserThemePreferences | null;
  activeTheme: ReturnType<typeof getThemeById>;
  themes: typeof BRIEFREADY_THEMES;
  setThemePreferences: (next: UserThemePreferences) => void;
  setPreviewPreferences: (preview: UserThemePreferences | null) => void;
  selectQuickTheme: (themeId: ThemeId) => void;
  resetThemeToDefault: () => void;
  userStorageKey: string;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useClientStore();
  const userKey = (profile.email || profile.id || "default-client").toLowerCase();
  const storageKey = `briefready_theme_client_${userKey}`;

  const [preferences, setPreferences] = useState<UserThemePreferences>(() =>
    getDefaultPreferencesForTheme("midnight-glass")
  );
  const [previewPreferences, setPreviewPreferences] =
    useState<UserThemePreferences | null>(null);
  const [loadedKey, setLoadedKey] = useState<string>("");

  // Load independent user preference whenever user identity changes
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        setPreferences(JSON.parse(saved));
      } else {
        setPreferences(getDefaultPreferencesForTheme("midnight-glass"));
      }
    } catch {
      setPreferences(getDefaultPreferencesForTheme("midnight-glass"));
    } finally {
      setLoadedKey(storageKey);
    }
  }, [storageKey]);

  // Persist preference for this specific user only
  useEffect(() => {
    if (loadedKey !== storageKey) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(preferences));
    } catch {
      // ignore storage errors
    }
  }, [preferences, storageKey, loadedKey]);

  // Apply active (or live preview) CSS variables immediately to document root
  const effectivePrefs = previewPreferences || preferences;

  useEffect(() => {
    const vars = resolveThemeVariables(effectivePrefs);
    const root = document.documentElement;
    Object.entries(vars).forEach(([k, v]) => {
      root.style.setProperty(k, v);
    });
    if (effectivePrefs.mode === "light") {
      root.classList.remove("dark");
      root.classList.add("light");
    } else {
      root.classList.remove("light");
      root.classList.add("dark");
    }
  }, [effectivePrefs]);

  const setThemePreferences = (next: UserThemePreferences) => {
    setPreferences(next);
    setPreviewPreferences(null);
  };

  const selectQuickTheme = (themeId: ThemeId) => {
    setPreferences(getDefaultPreferencesForTheme(themeId));
    setPreviewPreferences(null);
  };

  const resetThemeToDefault = () => {
    setPreferences(getDefaultPreferencesForTheme(preferences.themeId));
    setPreviewPreferences(null);
  };

  return (
    <ThemeContext.Provider
      value={{
        preferences,
        previewPreferences,
        activeTheme: getThemeById(effectivePrefs.themeId),
        themes: BRIEFREADY_THEMES,
        setThemePreferences,
        setPreviewPreferences,
        selectQuickTheme,
        resetThemeToDefault,
        userStorageKey: storageKey,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useBriefReadyTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useBriefReadyTheme must be used inside ThemeProvider");
  return ctx;
}
