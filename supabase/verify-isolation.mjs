import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const out = {};
  for (const rawLine of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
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

const rawUrl = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseUrl = rawUrl ? new URL(rawUrl).origin : "";
const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!supabaseUrl || !anonKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  process.exit(1);
}

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function run() {
  console.log("\n=== Running BriefReady Supabase Isolation & RLS Verification ===");

  // 1. Check migration 02 tables exist
  const anonClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { error: convCheckErr } = await anonClient
    .from("conversations")
    .select("id")
    .limit(1);

  if (convCheckErr) {
    console.error(
      `\n[BLOCKED] conversations table check failed: ${convCheckErr.message}\n` +
        "Please run supabase/02_user_isolation_and_messaging.sql in Supabase Dashboard -> SQL Editor first.\n"
    );
    process.exit(2);
  }

  // 2. Sign in as User A (client1@briefready.dev) and User B (client2@briefready.dev)
  const clientA = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const clientB = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const authA = await clientA.auth.signInWithPassword({
    email: "client1@briefready.dev",
    password: "ClientPass123!",
  });
  assert(!authA.error && authA.data.user, `Sign in A failed: ${authA.error?.message}`);
  const userAId = authA.data.user.id;

  const authB = await clientB.auth.signInWithPassword({
    email: "client2@briefready.dev",
    password: "ClientPass123!",
  });
  assert(!authB.error && authB.data.user, `Sign in B failed: ${authB.error?.message}`);
  const userBId = authB.data.user.id;

  // 3. Profile isolation check
  const { data: profsA } = await clientA.from("profiles").select("id, email");
  assert(
    profsA && profsA.length === 1 && profsA[0].id === userAId,
    `User A should only see own profile, got: ${JSON.stringify(profsA)}`
  );
  console.log("[PASS] User A reads only own profile (RLS blocks User B and demo profiles)");

  const { data: profsB } = await clientB.from("profiles").select("id, email");
  assert(
    profsB && profsB.length === 1 && profsB[0].id === userBId,
    `User B should only see own profile, got: ${JSON.stringify(profsB)}`
  );
  console.log("[PASS] User B reads only own profile");

  // 4. Demo isolation check: Authenticated users must NOT see is_demo = TRUE projects/conversations
  const { data: projsA } = await clientA.from("projects").select("id, is_demo");
  assert(
    (projsA || []).every((p) => p.is_demo === false),
    `Authenticated User A saw demo project: ${JSON.stringify(projsA)}`
  );
  console.log("[PASS] Authenticated users do NOT receive is_demo=true projects");

  // 5. Messaging isolation + persistence test (create private conversation for User A if serviceRoleKey available)
  const dev1 = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const authDev = await dev1.auth.signInWithPassword({
    email: "dev1@briefready.dev",
    password: "DevPass123!",
  });
  assert(!authDev.error && authDev.data.user, `Sign in dev1 failed: ${authDev.error?.message}`);
  const devId = authDev.data.user.id;

  const testConvId = `conv-test-rls-${Date.now()}`;
  const testMsgId = `msg-test-rls-${Date.now()}`;

  const { error: createConvErr } = await clientA.from("conversations").insert({
    id: testConvId,
    project_title: "RLS Isolation Test Thread",
    client_id: userAId,
    freelancer_id: devId,
    client_name: "Elena Vance",
    freelancer_name: "Marcus Lindqvist",
    is_demo: false,
  });
  assert(!createConvErr, `Create conversation A failed: ${createConvErr?.message}`);

  const { error: sendMsgErr } = await clientA.from("messages").insert({
    id: testMsgId,
    conversation_id: testConvId,
    sender_id: userAId,
    sender_name: "Elena Vance",
    sender_role: "client",
    content: "Private message from User A",
  });
  assert(!sendMsgErr, `Send message A failed: ${sendMsgErr?.message}`);

  // User A and Dev1 should both see the conversation & message
  const { data: convsA } = await clientA
    .from("conversations")
    .select("id")
    .eq("id", testConvId);
  assert(convsA?.length === 1, "User A should see her own conversation");

  const { data: convsDev } = await dev1
    .from("conversations")
    .select("id")
    .eq("id", testConvId);
  assert(convsDev?.length === 1, "Participant Dev1 should see User A's shared conversation");

  // User B (unauthorized) must NOT see User A's conversation or messages, and must NOT be able to insert into it
  const { data: convsB } = await clientB
    .from("conversations")
    .select("id")
    .eq("id", testConvId);
  assert(!convsB || convsB.length === 0, "RLS VIOLATION: User B saw User A's conversation!");

  const { data: msgsB } = await clientB
    .from("messages")
    .select("id")
    .eq("conversation_id", testConvId);
  assert(!msgsB || msgsB.length === 0, "RLS VIOLATION: User B saw User A's messages!");

  const { error: spoofErr } = await clientB.from("messages").insert({
    id: `msg-spoof-${Date.now()}`,
    conversation_id: testConvId,
    sender_id: userBId,
    sender_name: "Arjun Mehta",
    sender_role: "client",
    content: "Unauthorized injection attempt",
  });
  assert(Boolean(spoofErr), "RLS VIOLATION: User B was able to insert into User A's conversation!");
  console.log("[PASS] Messaging isolation & RLS cross-user access block verified");

  // 6. Demo anon check: anon can read is_demo = TRUE project/conversation, cannot read real users
  const { data: demoProjs } = await anonClient.from("projects").select("id, is_demo");
  assert(
    demoProjs && demoProjs.some((p) => p.id === "proj-northstar") && demoProjs.every((p) => p.is_demo === true),
    `Demo anon project check failed: ${JSON.stringify(demoProjs)}`
  );
  const { data: demoProfs } = await anonClient.from("profiles").select("id, is_demo");
  assert(
    demoProfs && demoProfs.every((p) => p.is_demo === true),
    `RLS VIOLATION: Anon saw non-demo profiles: ${JSON.stringify(demoProfs)}`
  );
  console.log("[PASS] Demo mode works on is_demo=true without exposing real users");

  // Cleanup test conversation
  if (serviceRoleKey) {
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await admin.from("conversations").delete().eq("id", testConvId);
  } else {
    await clientA.from("conversations").delete().eq("id", testConvId);
  }

  console.log("\nALL SUPABASE ISOLATION & RLS TESTS PASSED.\n");
}

run().catch((err) => {
  console.error("\n[FAIL]", err instanceof Error ? err.message : err);
  process.exit(1);
});

