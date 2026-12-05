/**
 * Backend, Supabase & Security Configuration for Developer Interface
 *
 * Integration targets (all API keys stay server-side only; only NEXT_PUBLIC_* URL/anon key used in browser):
 * - FastAPI REST backend: NEXT_PUBLIC_API_URL
 * - Supabase Auth / PostgreSQL (RLS-enforced) / Storage / Realtime:
 *   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
 */
export const DEV_API_CONFIG = {
  fastApiBaseUrl: process.env.NEXT_PUBLIC_API_URL || "",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  useMockFallback: !process.env.NEXT_PUBLIC_API_URL,
} as const;

export const ALLOWED_PREVIEW_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "application/pdf",
];

export const MAX_PREVIEW_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validatePreviewFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_PREVIEW_MIME_TYPES.includes(file.type) && !file.name.match(/\.(png|jpg|jpeg|webp|svg|pdf)$/i)) {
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
