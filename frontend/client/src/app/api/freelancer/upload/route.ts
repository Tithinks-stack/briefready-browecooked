import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabaseServer";

const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

function sanitizeFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "file";
}

function hasPdfSignature(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 // F
  );
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const { user, userClient, adminClient } = auth;
  if (user.role !== "freelancer" && user.role !== "admin") {
    return NextResponse.json(
      { error: "Only freelancer or admin accounts may upload profile assets" },
      { status: 403 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart form data" }, { status: 400 });
  }

  const file = formData.get("file");
  const kind = String(formData.get("kind") || "");
  const projectId = String(formData.get("projectId") || "general").replace(
    /[^a-zA-Z0-9_-]/g,
    ""
  );

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File is required" }, { status: 400 });
  }

  if (kind !== "resume" && kind !== "avatar" && kind !== "screenshot") {
    return NextResponse.json({ error: "Invalid upload kind" }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  if (kind === "resume") {
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      return NextResponse.json(
        { error: "Resume must be a PDF file (.pdf)" },
        { status: 400 }
      );
    }
    if (bytes.byteLength > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: "Resume PDF must be 10 MB or smaller" },
        { status: 400 }
      );
    }
    if (!hasPdfSignature(bytes)) {
      return NextResponse.json(
        { error: "Invalid PDF file content" },
        { status: 400 }
      );
    }

    const cleanName = sanitizeFilename(file.name);
    const objectPath = `${user.id}/${Date.now()}-${cleanName}`;

    const { error: uploadError } = await userClient.storage
      .from("freelancer-resumes")
      .upload(objectPath, bytes, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    const storageClient = adminClient || userClient;
    const { data: signed } = await storageClient.storage
      .from("freelancer-resumes")
      .createSignedUrl(objectPath, 3600);

    return NextResponse.json({
      bucket: "freelancer-resumes",
      path: objectPath,
      filename: file.name,
      url: signed?.signedUrl || "",
    });
  }

  // Avatar or Project Screenshot (image)
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Image must be PNG, JPEG, or WebP" },
      { status: 400 }
    );
  }
  if (bytes.byteLength > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { error: "Image must be 5 MB or smaller" },
      { status: 400 }
    );
  }

  const cleanName = sanitizeFilename(file.name);
  const folder = kind === "avatar" ? "avatar" : `projects/${projectId}`;
  const objectPath = `${user.id}/${folder}/${Date.now()}-${cleanName}`;

  const { error: uploadError } = await userClient.storage
    .from("freelancer-media")
    .upload(objectPath, bytes, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { data: pub } = userClient.storage
    .from("freelancer-media")
    .getPublicUrl(objectPath);

  return NextResponse.json({
    bucket: "freelancer-media",
    path: objectPath,
    filename: file.name,
    url: pub.publicUrl,
  });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  let body: { bucket?: string; path?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const bucket = body.bucket;
  const objectPath = String(body.path || "");

  if (bucket !== "freelancer-resumes" && bucket !== "freelancer-media") {
    return NextResponse.json({ error: "Invalid storage bucket" }, { status: 400 });
  }

  if (
    auth.user.role !== "admin" &&
    !objectPath.startsWith(`${auth.user.id}/`)
  ) {
    return NextResponse.json({ error: "Forbidden storage path" }, { status: 403 });
  }

  const { error } = await auth.userClient.storage
    .from(bucket)
    .remove([objectPath]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
