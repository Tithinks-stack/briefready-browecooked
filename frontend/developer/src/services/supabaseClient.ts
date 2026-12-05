import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { DEV_API_CONFIG } from "@/services/apiConfig";

let cachedClient: SupabaseClient | null = null;

/**
 * Returns a configured Supabase client when NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_ANON_KEY are provided. Returns null in offline prototype mode.
 *
 * Security notes:
 * - Row Level Security (RLS) restricts reads/writes by authenticated user role & project membership.
 * - Attachments use private buckets + short-lived signed URLs.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!DEV_API_CONFIG.supabaseUrl || !DEV_API_CONFIG.supabaseAnonKey) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(
      DEV_API_CONFIG.supabaseUrl,
      DEV_API_CONFIG.supabaseAnonKey
    );
  }
  return cachedClient;
}
