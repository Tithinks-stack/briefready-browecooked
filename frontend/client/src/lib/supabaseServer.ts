import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@/types";

export interface AuthenticatedServerUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  professionalTitle: string | null;
  bio: string | null;
  onboarded: boolean;
}

function getEnvConfig() {
  const rawUrl = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim();
  let url = rawUrl;
  try {
    if (rawUrl) url = new URL(rawUrl).origin;
  } catch {
    // keep rawUrl
  }
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  return { url, anonKey, serviceRoleKey };
}

export function createUserScopedSupabaseClient(
  accessToken: string
): SupabaseClient | null {
  const { url, anonKey } = getEnvConfig();
  if (!url || !anonKey) return null;

  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

export function createServiceRoleSupabaseClient(): SupabaseClient | null {
  if (typeof window !== "undefined") {
    throw new Error("Service role client must never be created in the browser");
  }
  const { url, serviceRoleKey } = getEnvConfig();
  if (!url || !serviceRoleKey) return null;

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function extractBearerToken(req: NextRequest): string | null {
  const header = req.headers.get("authorization") || "";
  if (!header.toLowerCase().startsWith("bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}

export async function requireAuthenticatedUser(req: NextRequest): Promise<
  | {
      ok: true;
      token: string;
      user: AuthenticatedServerUser;
      userClient: SupabaseClient;
      adminClient: SupabaseClient | null;
    }
  | { ok: false; response: NextResponse }
> {
  const token = extractBearerToken(req);
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  const userClient = createUserScopedSupabaseClient(token);
  if (!userClient) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Supabase is not configured on the server" },
        { status: 503 }
      ),
    };
  }

  const { data: authData, error: authError } = await userClient.auth.getUser(token);
  if (authError || !authData.user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid or expired session" },
        { status: 401 }
      ),
    };
  }

  const adminClient = createServiceRoleSupabaseClient();
  const dbClient = adminClient || userClient;

  const { data: profileRow, error: profileError } = await dbClient
    .from("profiles")
    .select("id, email, full_name, role, professional_title, bio, onboarded")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: profileError.message },
        { status: 500 }
      ),
    };
  }

  const rawMetaRole = authData.user.user_metadata?.role;
  const authoritativeRole: UserRole =
    profileRow?.role === "admin"
      ? "admin"
      : profileRow?.role === "freelancer" ||
          (!profileRow && (rawMetaRole === "freelancer" || rawMetaRole === "developer"))
        ? "freelancer"
        : "client";

  const fullName =
    (profileRow?.full_name as string | undefined) ||
    (authData.user.user_metadata?.full_name as string | undefined) ||
    (authData.user.email || "User").split("@")[0];

  const email = (profileRow?.email as string | undefined) || authData.user.email || "";

  // Ensure profile row exists if user just verified email
  if (!profileRow) {
    const companyOrTitle =
      typeof authData.user.user_metadata?.company_or_title === "string"
        ? authData.user.user_metadata.company_or_title
        : null;

    await dbClient.from("profiles").upsert({
      id: authData.user.id,
      email,
      full_name: fullName,
      role: authoritativeRole === "admin" ? "client" : authoritativeRole,
      company: authoritativeRole === "client" ? companyOrTitle : null,
      professional_title: authoritativeRole === "freelancer" ? companyOrTitle : null,
      onboarded: authoritativeRole === "client",
      is_demo: false,
    });
  }

  return {
    ok: true,
    token,
    userClient,
    adminClient,
    user: {
      id: authData.user.id,
      email,
      fullName,
      role: authoritativeRole,
      professionalTitle: (profileRow?.professional_title as string | null) ?? null,
      bio: (profileRow?.bio as string | null) ?? null,
      onboarded: Boolean(profileRow?.onboarded),
    },
  };
}

export async function requireAdminUser(req: NextRequest): Promise<
  | {
      ok: true;
      token: string;
      user: AuthenticatedServerUser;
      userClient: SupabaseClient;
      dbClient: SupabaseClient;
    }
  | { ok: false; response: NextResponse }
> {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth;

  if (auth.user.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Administrator privileges required" },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    token: auth.token,
    user: auth.user,
    userClient: auth.userClient,
    dbClient: auth.adminClient || auth.userClient,
  };
}
