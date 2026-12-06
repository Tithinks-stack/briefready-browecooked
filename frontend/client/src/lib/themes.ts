export type ThemeId =
  | "midnight-glass"
  | "aurora-glass"
  | "lavender-dream"
  | "oceanic-glass"
  | "emerald-luxe"
  | "rose-quartz"
  | "arctic-frost"
  | "obsidian-neon";

export type ThemeMode = "dark" | "light";
export type GlowLevel = "subtle" | "strong";

export interface BriefReadyThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  defaultMode: ThemeMode;
  bgDark: string;
  bgLight: string;
  sidebarDark: string;
  sidebarLight: string;
  surfaceDark: string;
  surfaceLight: string;
  cardAlphaDefault: number;
  borderDark: string;
  borderLight: string;
  primaryAccent: string;
  secondaryAccent: string;
  textDark: string;
  textLight: string;
  mutedDark: string;
  mutedLight: string;
  chartColors: [string, string, string, string];
  swatchGradient: string;
}

export interface UserThemePreferences {
  themeId: ThemeId;
  mode: ThemeMode;
  accentOverride: string | null;
  glassTransparency: number; // 0.03 to 0.16
  bgIntensity: number; // 0.5 to 1.5
  glowLevel: GlowLevel;
}

export const BRIEFREADY_THEMES: BriefReadyThemeDefinition[] = [
  {
    id: "midnight-glass",
    name: "Midnight Glass",
    tagline: "Deep navy canvas with indigo & lavender glass",
    defaultMode: "dark",
    bgDark: "#080D1A",
    bgLight: "#EEF2FF",
    sidebarDark: "#0D1425",
    sidebarLight: "#E2E8FA",
    surfaceDark: "#111B30",
    surfaceLight: "#FFFFFF",
    cardAlphaDefault: 0.06,
    borderDark: "rgba(255, 255, 255, 0.10)",
    borderLight: "rgba(30, 41, 59, 0.12)",
    primaryAccent: "#8B9CFF",
    secondaryAccent: "#A78BFA",
    textDark: "#F4F6FC",
    textLight: "#0F172A",
    mutedDark: "#929DB3",
    mutedLight: "#475569",
    chartColors: ["#8B9CFF", "#A78BFA", "#34D399", "#FBBF24"],
    swatchGradient: "linear-gradient(135deg, #080D1A 0%, #1B2750 55%, #8B9CFF 100%)",
  },
  {
    id: "aurora-glass",
    name: "Aurora Glass",
    tagline: "Charcoal slate with teal, cyan & violet aurora",
    defaultMode: "dark",
    bgDark: "#090E14",
    bgLight: "#ECFEFF",
    sidebarDark: "#0D161E",
    sidebarLight: "#DFF6FA",
    surfaceDark: "#11202B",
    surfaceLight: "#FFFFFF",
    cardAlphaDefault: 0.065,
    borderDark: "rgba(45, 212, 191, 0.16)",
    borderLight: "rgba(13, 148, 136, 0.16)",
    primaryAccent: "#2DD4BF",
    secondaryAccent: "#A855F7",
    textDark: "#F0FDFA",
    textLight: "#0F172A",
    mutedDark: "#94A3B8",
    mutedLight: "#475569",
    chartColors: ["#2DD4BF", "#22D3EE", "#A855F7", "#34D399"],
    swatchGradient: "linear-gradient(135deg, #090E14 0%, #134E4A 50%, #2DD4BF 100%)",
  },
  {
    id: "lavender-dream",
    name: "Lavender Dream",
    tagline: "Soft twilight lavender with calm violet glass",
    defaultMode: "dark",
    bgDark: "#140F24",
    bgLight: "#F5F2FF",
    sidebarDark: "#1B1530",
    sidebarLight: "#EBE5FF",
    surfaceDark: "#221A3D",
    surfaceLight: "#FFFFFF",
    cardAlphaDefault: 0.075,
    borderDark: "rgba(192, 132, 252, 0.18)",
    borderLight: "rgba(124, 58, 237, 0.14)",
    primaryAccent: "#C084FC",
    secondaryAccent: "#8B5CF6",
    textDark: "#FAF5FF",
    textLight: "#1E1B4B",
    mutedDark: "#BEB3D9",
    mutedLight: "#5B5478",
    chartColors: ["#C084FC", "#8B5CF6", "#38BDF8", "#F472B6"],
    swatchGradient: "linear-gradient(135deg, #140F24 0%, #4C1D95 55%, #C084FC 100%)",
  },
  {
    id: "oceanic-glass",
    name: "Oceanic Glass",
    tagline: "Deep ocean blue with aqua & turquoise light",
    defaultMode: "dark",
    bgDark: "#061526",
    bgLight: "#EFF8FF",
    sidebarDark: "#0A1E34",
    sidebarLight: "#DFEFFD",
    surfaceDark: "#0F2945",
    surfaceLight: "#FFFFFF",
    cardAlphaDefault: 0.065,
    borderDark: "rgba(56, 189, 248, 0.16)",
    borderLight: "rgba(2, 132, 199, 0.14)",
    primaryAccent: "#38BDF8",
    secondaryAccent: "#2DD4BF",
    textDark: "#F0F9FF",
    textLight: "#0C1E33",
    mutedDark: "#93B4D4",
    mutedLight: "#476582",
    chartColors: ["#38BDF8", "#2DD4BF", "#818CF8", "#FBBF24"],
    swatchGradient: "linear-gradient(135deg, #061526 0%, #0C4A6E 55%, #38BDF8 100%)",
  },
  {
    id: "emerald-luxe",
    name: "Emerald Luxe",
    tagline: "Forest emerald surfaces with mint highlights",
    defaultMode: "dark",
    bgDark: "#061410",
    bgLight: "#ECFDF5",
    sidebarDark: "#0A1E18",
    sidebarLight: "#D9F7EA",
    surfaceDark: "#102B23",
    surfaceLight: "#FFFFFF",
    cardAlphaDefault: 0.06,
    borderDark: "rgba(52, 211, 153, 0.16)",
    borderLight: "rgba(5, 150, 105, 0.15)",
    primaryAccent: "#34D399",
    secondaryAccent: "#6EE7B7",
    textDark: "#ECFDF5",
    textLight: "#06231B",
    mutedDark: "#8EB8A8",
    mutedLight: "#3F6256",
    chartColors: ["#34D399", "#6EE7B7", "#22D3EE", "#FBBF24"],
    swatchGradient: "linear-gradient(135deg, #061410 0%, #064E3B 55%, #34D399 100%)",
  },
  {
    id: "rose-quartz",
    name: "Rose Quartz",
    tagline: "Muted rose dusk with soft orchid glass",
    defaultMode: "dark",
    bgDark: "#1A1019",
    bgLight: "#FDF2F7",
    sidebarDark: "#231521",
    sidebarLight: "#FBE5EF",
    surfaceDark: "#2D1B2A",
    surfaceLight: "#FFFFFF",
    cardAlphaDefault: 0.07,
    borderDark: "rgba(251, 113, 133, 0.18)",
    borderLight: "rgba(190, 24, 93, 0.14)",
    primaryAccent: "#FB7185",
    secondaryAccent: "#C084FC",
    textDark: "#FFF1F5",
    textLight: "#2D1325",
    mutedDark: "#CFAAB9",
    mutedLight: "#6E4B5D",
    chartColors: ["#FB7185", "#C084FC", "#FBBF24", "#34D399"],
    swatchGradient: "linear-gradient(135deg, #1A1019 0%, #831843 55%, #FB7185 100%)",
  },
  {
    id: "arctic-frost",
    name: "Arctic Frost",
    tagline: "Crisp cool white & icy blue frosted panels",
    defaultMode: "light",
    bgDark: "#0C1524",
    bgLight: "#EDF4FC",
    sidebarDark: "#111E33",
    sidebarLight: "#E2ECF8",
    surfaceDark: "#172742",
    surfaceLight: "#FFFFFF",
    cardAlphaDefault: 0.72,
    borderDark: "rgba(96, 165, 250, 0.18)",
    borderLight: "rgba(37, 99, 235, 0.14)",
    primaryAccent: "#2563EB",
    secondaryAccent: "#0EA5E9",
    textDark: "#F0F7FF",
    textLight: "#0F172A",
    mutedDark: "#94A3B8",
    mutedLight: "#475569",
    chartColors: ["#2563EB", "#0EA5E9", "#10B981", "#8B5CF6"],
    swatchGradient: "linear-gradient(135deg, #EDF4FC 0%, #BFDBFE 55%, #2563EB 100%)",
  },
  {
    id: "obsidian-neon",
    name: "Obsidian Neon",
    tagline: "Pitch obsidian with electric violet & cyan edge",
    defaultMode: "dark",
    bgDark: "#05050A",
    bgLight: "#F3F4F8",
    sidebarDark: "#0A0A12",
    sidebarLight: "#E5E7F0",
    surfaceDark: "#11111D",
    surfaceLight: "#FFFFFF",
    cardAlphaDefault: 0.055,
    borderDark: "rgba(34, 211, 238, 0.22)",
    borderLight: "rgba(109, 40, 217, 0.15)",
    primaryAccent: "#22D3EE",
    secondaryAccent: "#D946EF",
    textDark: "#F8FAFC",
    textLight: "#09090B",
    mutedDark: "#94A3B8",
    mutedLight: "#52525B",
    chartColors: ["#22D3EE", "#D946EF", "#A855F7", "#34D399"],
    swatchGradient: "linear-gradient(135deg, #05050A 0%, #3B0764 55%, #22D3EE 100%)",
  },
];

export const ACCENT_PRESETS = [
  "#8B9CFF",
  "#2DD4BF",
  "#C084FC",
  "#38BDF8",
  "#34D399",
  "#FB7185",
  "#2563EB",
  "#22D3EE",
];

export function getThemeById(id: ThemeId): BriefReadyThemeDefinition {
  return (
    BRIEFREADY_THEMES.find((t) => t.id === id) || BRIEFREADY_THEMES[0]
  );
}

export function getDefaultPreferencesForTheme(
  id: ThemeId = "midnight-glass"
): UserThemePreferences {
  const def = getThemeById(id);
  return {
    themeId: def.id,
    mode: def.defaultMode,
    accentOverride: null,
    glassTransparency: def.cardAlphaDefault,
    bgIntensity: 1,
    glowLevel: "subtle",
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(139, 156, 255, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function resolveThemeVariables(prefs: UserThemePreferences): Record<string, string> {
  const def = getThemeById(prefs.themeId);
  const isLight = prefs.mode === "light";
  const accent = prefs.accentOverride || def.primaryAccent;
  const accent2 = def.secondaryAccent;

  const bg = isLight ? def.bgLight : def.bgDark;
  const sidebar = isLight ? def.sidebarLight : def.sidebarDark;
  const surface = isLight ? def.surfaceLight : def.surfaceDark;
  const border = isLight ? def.borderLight : def.borderDark;
  const text = isLight ? def.textLight : def.textDark;
  const muted = isLight ? def.mutedLight : def.mutedDark;

  const glowBase = prefs.glowLevel === "strong" ? 0.24 : 0.13;
  const glow1 = Math.min(0.42, glowBase * prefs.bgIntensity);
  const glow2 = Math.min(0.36, glowBase * 0.8 * prefs.bgIntensity);

  const cardRgb = isLight ? "255, 255, 255" : "255, 255, 255";
  const cardAlpha = isLight
    ? Math.max(0.55, Math.min(0.92, prefs.glassTransparency + 0.55))
    : prefs.glassTransparency;

  const gradient = `radial-gradient(ellipse 65% 45% at 15% -5%, ${hexToRgba(
    accent,
    glow1
  )}, transparent 70%), radial-gradient(ellipse 55% 40% at 88% 8%, ${hexToRgba(
    accent2,
    glow2
  )}, transparent 70%), radial-gradient(ellipse 45% 35% at 50% 100%, ${hexToRgba(
    accent,
    glow1 * 0.45
  )}, transparent 70%)`;

  const shadow =
    prefs.glowLevel === "strong"
      ? `0 12px 40px ${hexToRgba(accent, isLight ? 0.14 : 0.18)}, 0 8px 30px rgba(2,6,23,${isLight ? 0.08 : 0.48}), inset 0 1px 0 rgba(255,255,255,${isLight ? 0.65 : 0.12})`
      : `0 8px 32px rgba(2,6,23,${isLight ? 0.07 : 0.42}), inset 0 1px 0 rgba(255,255,255,${isLight ? 0.55 : 0.08})`;

  return {
    "--br-bg": bg,
    "--br-sidebar": sidebar,
    "--br-surface": surface,
    "--br-card-rgb": cardRgb,
    "--br-card-alpha": String(cardAlpha),
    "--br-card-bg": `rgba(${cardRgb}, ${cardAlpha})`,
    "--br-border": border,
    "--br-accent": accent,
    "--br-accent-2": accent2,
    "--br-accent-soft": hexToRgba(accent, isLight ? 0.12 : 0.16),
    "--br-text": text,
    "--br-muted": muted,
    "--br-gradient": gradient,
    "--br-shadow": shadow,
    "--br-chart-1": accent,
    "--br-chart-2": accent2,
    "--br-chart-3": def.chartColors[2],
    "--br-chart-4": def.chartColors[3],
  };
}
