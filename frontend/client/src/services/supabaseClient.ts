import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { API_CONFIG } from "@/services/apiConfig";
import { AuthSession, UserRole } from "@/types";

let cachedClient: SupabaseClient | null = null;

/**
 * Returns a configured Supabase client when NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_ANON_KEY are provided. Returns null in unconfigured
 * local development / demo-only environments.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!API_CONFIG.supabaseUrl || !API_CONFIG.supabaseAnonKey) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(API_CONFIG.supabaseUrl, API_CONFIG.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return cachedClient;
}

export function isSupabaseConfigured(): boolean {
  return API_CONFIG.isSupabaseConfigured;
}

export interface AuthResult {
  session?: AuthSession;
  needsEmailConfirmation?: boolean;
  error?: string;
}

/**
 * Resolves the authoritative user role from the Supabase `profiles` table,
 * falling back to verified user_metadata only if the profile row is not yet created.
 */
async function resolveAuthoritativeProfile(
  client: SupabaseClient,
  userId: string,
  fallbackEmail: string,
  metadata?: Record<string, unknown>
): Promise<AuthSession> {
  const { data: profileRow } = await client
    .from("profiles")
    .select("id, email, full_name, role")
    .eq("id", userId)
    .maybeSingle();

  const rawRole = profileRow?.role ?? metadata?.role;
  const authoritativeRole: UserRole =
    rawRole === "freelancer" || rawRole === "developer" ? "freelancer" : "client";

  const displayName =
    (profileRow?.full_name as string | undefined) ||
    (metadata?.full_name as string | undefined) ||
    fallbackEmail.split("@")[0];

  // Ensure a profile row exists on first sign-in (e.g., after email confirmation)
  if (!profileRow) {
    const companyOrTitle =
      typeof metadata?.company_or_title === "string"
        ? metadata.company_or_title
        : null;
    await client.from("profiles").upsert({
      id: userId,
      email: fallbackEmail,
      full_name: displayName,
      role: authoritativeRole,
      company: authoritativeRole === "client" ? companyOrTitle : null,
      professional_title: authoritativeRole === "freelancer" ? companyOrTitle : null,
      onboarded: true,
      is_demo: false,
    });
  }

  return {
    mode: "supabase",
    role: authoritativeRole,
    userId,
    email: (profileRow?.email as string | undefined) || fallbackEmail,
    displayName,
    isDemo: false,
  };
}

export async function supabaseGetActiveSession(): Promise<AuthSession | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { data, error } = await client.auth.getSession();
  if (error || !data.session?.user) return null;

  const user = data.session.user;
  return resolveAuthoritativeProfile(
    client,
    user.id,
    user.email || "",
    user.user_metadata
  );
}

export async function supabaseSignIn(
  email: string,
  password: string
): Promise<AuthResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      error:
        "Supabase Auth is not configured in this environment. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, or use the Judging Demo buttons below.",
    };
  }

  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    return { error: error?.message || "Unable to sign in. Check your credentials." };
  }

  const session = await resolveAuthoritativeProfile(
    client,
    data.user.id,
    data.user.email || email,
    data.user.user_metadata
  );

  return { session };
}

export async function supabaseSignUp(input: {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  companyOrTitle: string;
}): Promise<AuthResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      error:
        "Supabase Auth is not configured in this environment. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, or explore using the Judging Demo buttons below.",
    };
  }

  const { data, error } = await client.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName,
        role: input.role,
        company_or_title: input.companyOrTitle,
      },
    },
  });

  if (error || !data.user) {
    return { error: error?.message || "Registration failed." };
  }

  // Persist authoritative role in public.profiles when session is active
  if (data.session) {
    await client.from("profiles").upsert({
      id: data.user.id,
      email: input.email,
      full_name: input.fullName,
      role: input.role,
      company: input.role === "client" ? input.companyOrTitle : null,
      professional_title: input.role === "freelancer" ? input.companyOrTitle : null,
      onboarded: true,
      is_demo: false,
    });

    const session = await resolveAuthoritativeProfile(
      client,
      data.user.id,
      input.email,
      data.user.user_metadata
    );
    return { session };
  }

  return { needsEmailConfirmation: true };
}

export async function supabaseResetPassword(email: string): Promise<{ error?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      error:
        "Supabase Auth is not configured in this environment. Configure Supabase environment variables to send password recovery emails.",
    };
  }
  const { error } = await client.auth.resetPasswordForEmail(email);
  return error ? { error: error.message } : {};
}

export async function supabaseSignOut(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}
