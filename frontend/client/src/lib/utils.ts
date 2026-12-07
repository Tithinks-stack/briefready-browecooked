import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function formatRelativeDate(isoDate: string): string {
  const date = new Date(isoDate);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatShortDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function validateLivePreviewUrl(rawUrl: string): {
  valid: boolean;
  reason?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { valid: true };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return {
        valid: false,
        reason: "Only http:// or https:// preview URLs are permitted.",
      };
    }
    const host = parsed.hostname.toLowerCase();
    const blockedHosts = ["localhost", "127.0.0.1", "0.0.0.0", "169.254.169.254", "::1"];
    if (
      blockedHosts.includes(host) ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return {
        valid: false,
        reason: "Localhost and private network URLs are blocked for security.",
      };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: "Enter a valid URL (e.g., https://preview.example.com)." };
  }
}

export const ALLOWED_PREVIEW_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "application/pdf",
];

export const MAX_PREVIEW_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validatePreviewFile(file: File): { valid: boolean; error?: string } {
  if (
    !ALLOWED_PREVIEW_MIME_TYPES.includes(file.type) &&
    !file.name.match(/\.(png|jpg|jpeg|webp|svg|pdf)$/i)
  ) {
    return {
      valid: false,
      error: "Unsupported file type. Upload PNG, JPG, WEBP, SVG, or PDF previews only.",
    };
  }
  if (file.size > MAX_PREVIEW_FILE_BYTES) {
    return {
      valid: false,
      error: "File exceeds 10 MB limit.",
    };
  }
  return { valid: true };
}

