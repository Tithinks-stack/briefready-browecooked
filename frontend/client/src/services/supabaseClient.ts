import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { API_CONFIG } from "@/services/apiConfig";
import { AuthSession, FreelancerProfileStatus, UserRole } from "@/types";

let cachedClient: SupabaseClient | null = null;
const SESSION_CACHE_PREFIX = "briefready_session_cache_v2_";

function writeCachedSession(session: AuthSession): void {
  if (typeof window === "undefined" || !session.userId) return;
  try {
    window.localStorage.setItem(
      `${SESSION_CACHE_PREFIX}${session.userId}`,
      JSON.stringify(session)
    );
  } catch {
    // ignore storage errors
  }
}

function readCachedSession(userId: string): AuthSession | null {
  if (typeof window === "undefined" || !userId) return null;
  try {
    const raw = window.localStorage.getItem(`${SESSION_CACHE_PREFIX}${userId}`);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

function clearAllCachedSessions(): void {
  if (typeof window === "undefined") return;
  try {
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(SESSION_CACHE_PREFIX)) {
        window.localStorage.removeItem(key);
      }
    }
  } catch {
    // ignore
  }
}

/**
 * Returns a configured Supabase client when NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_ANON_KEY are provided. Returns null in unconfigured
 * local environments.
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

export async function supabaseGetAccessToken(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token || null;
}

/**
 * Resolves the authoritative user role from the Supabase `profiles` table,
 * falling back to verified user_metadata (never allowing self-assigned admin)
 * when the profile row is not yet created.
 */
async function resolveAuthoritativeProfile(
  client: SupabaseClient,
  userId: string,
  fallbackEmail: string,
  metadata?: Record<string, unknown>
): Promise<AuthSession> {
  const hintRole = metadata?.role;
  const shouldCheckFreelancer = hintRole !== "client";

  const [profileRes, fpRes] = await Promise.all([
    client
      .from("profiles")
      .select("id, email, full_name, role")
      .eq("id", userId)
      .maybeSingle(),
    shouldCheckFreelancer
      ? client
          .from("freelancer_profiles")
          .select("status")
          .eq("user_id", userId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const profileRow = profileRes.data;
  const rawRole = profileRow?.role ?? metadata?.role;
  const authoritativeRole: UserRole =
    profileRow?.role === "admin"
      ? "admin"
      : rawRole === "freelancer" || rawRole === "developer"
        ? "freelancer"
        : "client";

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
    void client.from("profiles").upsert({
      id: userId,
      email: fallbackEmail,
      full_name: displayName,
      role: authoritativeRole === "admin" ? "client" : authoritativeRole,
      company: authoritativeRole === "client" ? companyOrTitle : null,
      professional_title: authoritativeRole === "freelancer" ? companyOrTitle : null,
      onboarded: authoritativeRole === "client",
      is_demo: false,
    });
  }

  let freelancerStatus: FreelancerProfileStatus | undefined;
  if (authoritativeRole === "freelancer") {
    freelancerStatus =
      (fpRes.data?.status as FreelancerProfileStatus | undefined) || "draft";
  }

  const session: AuthSession = {
    mode: "supabase",
    role: authoritativeRole,
    userId,
    email: (profileRow?.email as string | undefined) || fallbackEmail,
    displayName,
    isDemo: false,
    freelancerStatus,
  };
  writeCachedSession(session);
  return session;
}

/**
 * Reads local Supabase Auth session immediately (~2ms, zero network wait)
 * combined with cached profile metadata so workspaces render without delay.
 */
export async function supabaseGetFastCachedSession(): Promise<AuthSession | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { data, error } = await client.auth.getSession();
  if (error || !data.session?.user) return null;

  const user = data.session.user;
  const cached = readCachedSession(user.id);
  if (cached) return cached;

  const meta = user.user_metadata || {};
  const rawRole = meta.role;
  const role: UserRole =
    rawRole === "freelancer" || rawRole === "developer" ? "freelancer" : "client";

  return {
    mode: "supabase",
    role,
    userId: user.id,
    email: user.email || "",
    displayName: (meta.full_name as string | undefined) || user.email?.split("@")[0] || "User",
    isDemo: false,
    freelancerStatus: role === "freelancer" ? "draft" : undefined,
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
        "Supabase Auth is not configured in this environment. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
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
  role: "client" | "freelancer";
  companyOrTitle: string;
}): Promise<AuthResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      error:
        "Supabase Auth is not configured in this environment. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    };
  }

  const redirectNext =
    input.role === "freelancer" ? "/freelancer/onboarding" : "/client/dashboard";
  const emailRedirectTo =
    typeof window !== "undefined"
      ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(redirectNext)}`
      : undefined;

  const { data, error } = await client.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo,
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
      onboarded: input.role === "client",
      is_demo: false,
    });

    if (input.role === "freelancer") {
      await client.from("freelancer_profiles").upsert(
        {
          user_id: data.user.id,
          full_name: input.fullName,
          professional_headline: input.companyOrTitle || "",
          contact_email: input.email,
          current_role_title: input.companyOrTitle || null,
          status: "draft",
        },
        { onConflict: "user_id" }
      );
    }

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
  clearAllCachedSessions();
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}
