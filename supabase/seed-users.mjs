import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const out = {};
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key && val) out[key] = val;
  }
  return out;
}

const repoRoot = path.resolve(import.meta.dirname, "..");
const env = {
  ...loadEnvFile(path.join(repoRoot, "frontend", "client", ".env.local")),
  ...loadEnvFile(path.join(repoRoot, "supabase", ".env.seed")),
  ...process.env,
};

let supabaseUrl = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || "";
const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY || "";
const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

if (!supabaseUrl || (!serviceRoleKey && !anonKey)) {
  console.error(
    "\nMissing Supabase credentials.\n" +
      "1. Copy frontend/client/.env.example to frontend/client/.env.local and add NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY.\n" +
      "2. Copy supabase/.env.seed.example to supabase/.env.seed and add SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.\n" +
      "Then re-run: node supabase/seed-users.mjs\n"
  );
  process.exit(1);
}

try {
  const parsedUrl = new URL(supabaseUrl);
  if (parsedUrl.protocol !== "https:" || !parsedUrl.host.endsWith(".supabase.co")) {
    console.error(
      `\nInvalid Supabase URL format: expected https://<project-ref>.supabase.co (got protocol=${parsedUrl.protocol}, host=${parsedUrl.host}).\n`
    );
    process.exit(1);
  }
  supabaseUrl = parsedUrl.origin;
} catch {
  console.error(
    "\nInvalid Supabase URL: must start with https:// and be your Project URL from Supabase Dashboard -> Project Settings -> API.\n"
  );
  process.exit(1);
}

const SEED_USERS = [
  // 4 Client Accounts
  {
    email: "client1@briefready.dev",
    password: "ClientPass123!",
    fullName: "Elena Vance",
    role: "client",
    company: "Meridian Labs",
    professionalTitle: "VP of Product",
  },
  {
    email: "client2@briefready.dev",
    password: "ClientPass123!",
    fullName: "Arjun Mehta",
    role: "client",
    company: "FinPulse Technologies",
    professionalTitle: "Head of Digital Product",
  },
  {
    email: "client3@briefready.dev",
    password: "ClientPass123!",
    fullName: "Sofia Alvarez",
    role: "client",
    company: "HelioHealth Systems",
    professionalTitle: "Director of Clinical Ops",
  },
  {
    email: "client4@briefready.dev",
    password: "ClientPass123!",
    fullName: "Daniel Kim",
    role: "client",
    company: "Aurora Commerce",
    professionalTitle: "Product Lead",
  },
  // 4 Developer / Freelancer Accounts
  {
    email: "dev1@briefready.dev",
    password: "DevPass123!",
    fullName: "Marcus Lindqvist",
    role: "freelancer",
    company: "Studio Nord",
    professionalTitle: "Principal Product Engineer",
  },
  {
    email: "dev2@briefready.dev",
    password: "DevPass123!",
    fullName: "Priya Nair",
    role: "freelancer",
    company: "PixelCraft Systems",
    professionalTitle: "Senior Full-Stack Engineer",
  },
  {
    email: "dev3@briefready.dev",
    password: "DevPass123!",
    fullName: "Lucas Weber",
    role: "freelancer",
    company: "Veloce UI",
    professionalTitle: "Staff Frontend Architect",
  },
  {
    email: "dev4@briefready.dev",
    password: "DevPass123!",
    fullName: "Hana Sato",
    role: "freelancer",
    company: "Kanso Digital",
    professionalTitle: "Lead Product Designer & Engineer",
  },
];

const usingAdmin = Boolean(serviceRoleKey);
const supabase = createClient(
  supabaseUrl,
  usingAdmin ? serviceRoleKey : anonKey,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function ensureSchemaReady() {
  if (usingAdmin) {
    const { error: adminErr } = await supabase.auth.admin.listUsers({
      page: 1,
      perPage: 1,
    });
    if (adminErr) {
      console.error("\nAuth Admin check failed:", adminErr.message);
      console.error(
        "Make sure SUPABASE_SERVICE_ROLE_KEY in supabase/.env.seed is your 'service_role' / 'Secret' key (not the anon/publishable key).\n"
      );
      process.exit(1);
    }
  }

  const { error } = await supabase.from("profiles").select("id").limit(1);
  if (error) {
    console.error("\nCannot query public.profiles:", error.message);
    console.error(
      "Make sure you have executed supabase/mvp_schema.sql in your Supabase Dashboard -> SQL Editor first.\n"
    );
    process.exit(1);
  }
}

async function seedWithAdmin(user) {
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listErr) throw new Error(listErr.message);

  const existing = listData.users.find(
    (u) => u.email?.toLowerCase() === user.email.toLowerCase()
  );

  let userId = existing?.id;
  if (!existing) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: user.email,
      password: user.password,
      email_confirm: true,
      user_metadata: {
        full_name: user.fullName,
        role: user.role,
        company_or_title:
          user.role === "client" ? user.company : user.professionalTitle,
      },
    });
    if (error || !data.user) {
      throw new Error(error?.message || "Failed to create auth user");
    }
    userId = data.user.id;
  } else {
    const { error } = await supabase.auth.admin.updateUserById(existing.id, {
      password: user.password,
      email_confirm: true,
      user_metadata: {
        full_name: user.fullName,
        role: user.role,
        company_or_title:
          user.role === "client" ? user.company : user.professionalTitle,
      },
    });
    if (error) throw new Error(error.message);
  }

  const { error: profErr } = await supabase.from("profiles").upsert({
    id: userId,
    email: user.email,
    full_name: user.fullName,
    role: user.role,
    company: user.company,
    professional_title: user.professionalTitle,
    onboarded: true,
    is_demo: false,
  });
  if (profErr) throw new Error(`Profile upsert failed: ${profErr.message}`);

  return existing ? "updated" : "created";
}

async function seedWithAnon(user) {
  const { data, error } = await supabase.auth.signUp({
    email: user.email,
    password: user.password,
    options: {
      data: {
        full_name: user.fullName,
        role: user.role,
        company_or_title:
          user.role === "client" ? user.company : user.professionalTitle,
      },
    },
  });
  if (error) {
    if (/already registered/i.test(error.message)) {
      return "already exists (skipped)";
    }
    throw new Error(error.message);
  }
  if (data.session && data.user) {
    await supabase.from("profiles").upsert({
      id: data.user.id,
      email: user.email,
      full_name: user.fullName,
      role: user.role,
      company: user.company,
      professional_title: user.professionalTitle,
      onboarded: true,
      is_demo: false,
    });
    return "created (confirmed)";
  }
  return "created (needs email confirmation or service role key)";
}

async function verifyLogins() {
  if (!anonKey) {
    console.log("Skipping anon login check (NEXT_PUBLIC_SUPABASE_ANON_KEY not set).");
    return;
  }
  console.log("\nVerifying real sign-in + profile role lookup with anon key...");
  for (const sample of [SEED_USERS[0], SEED_USERS[4]]) {
    const client = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data, error } = await client.auth.signInWithPassword({
      email: sample.email,
      password: sample.password,
    });
    if (error || !data.user) {
      throw new Error(`Login check failed for ${sample.email}: ${error?.message}`);
    }
    const { data: prof, error: profErr } = await client
      .from("profiles")
      .select("role, full_name")
      .eq("id", data.user.id)
      .single();
    if (profErr || !prof) {
      throw new Error(`Profile lookup failed for ${sample.email}: ${profErr?.message}`);
    }
    console.log(`[VERIFIED] ${sample.email} -> role=${prof.role} (${prof.full_name})`);
  }
}

async function main() {
  if (process.argv.includes("--verify")) {
    await verifyLogins();
    console.log("\nVerification complete.\n");
    return;
  }

  console.log(
    `\nConnecting to Supabase (${usingAdmin ? "Admin Service Role" : "Anon SignUp"} mode)...`
  );
  await ensureSchemaReady();

  for (const user of SEED_USERS) {
    try {
      const status = usingAdmin
        ? await seedWithAdmin(user)
        : await seedWithAnon(user);
      console.log(
        `[OK] ${user.role.padEnd(10)} | ${user.email.padEnd(26)} | ${user.password} | ${status}`
      );
    } catch (err) {
      console.error(
        `[ERR] ${user.email}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }
  await verifyLogins();
  console.log("\nDone.\n");
}

main();

