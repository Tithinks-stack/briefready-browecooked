/**
 * Backend & External Integration Configuration
 *
 * Prepared for future integration with:
 * - FastAPI REST backend (NEXT_PUBLIC_API_URL)
 * - Supabase Auth, PostgreSQL & Storage (NEXT_PUBLIC_SUPABASE_URL)
 * - Gemini / LLM Brief & Annotation Interpretation (via FastAPI server proxy — never expose API keys in client code)
 * - Resend / SMTP transactional email notifications (via backend)
 */
export const API_CONFIG = {
  backendBaseUrl: process.env.NEXT_PUBLIC_API_URL || "",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  useMockServices: !process.env.NEXT_PUBLIC_API_URL,
} as const;
