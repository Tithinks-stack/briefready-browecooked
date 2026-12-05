/**
 * Backend & External Integration Configuration
 *
 * Prepared for future integration with:
 * - FastAPI REST backend (NEXT_PUBLIC_API_URL)
 * - Supabase Auth, PostgreSQL & Storage (NEXT_PUBLIC_SUPABASE_URL)
 * - Gemini / LLM Brief & Annotation Interpretation (via FastAPI server proxy — never expose API keys in client code)
 * - Resend / SMTP transactional email notifications (via backend)
 */
function normalizeSupabaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    return new URL(trimmed).origin;
  } catch {
    return trimmed;
  }
}

const supabaseUrl = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL || "");
const supabaseAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();

export const API_CONFIG = {
  backendBaseUrl: process.env.NEXT_PUBLIC_API_URL || "",
  supabaseUrl,
  supabaseAnonKey,
  isSupabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
  useMockServices: !process.env.NEXT_PUBLIC_API_URL,
} as const;
