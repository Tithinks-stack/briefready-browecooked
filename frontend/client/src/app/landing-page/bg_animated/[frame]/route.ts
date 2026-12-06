import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const FRAME_FILENAME_PATTERN = /^ezgif-frame-(00[1-9]|0[1-4][0-9]|050)\.jpg$/;

async function resolveFramesDir(): Promise<string | null> {
  const candidates = [
    path.resolve(process.cwd(), "..", "Landingpage", "bg_animated"),
    path.resolve(process.cwd(), "frontend", "Landingpage", "bg_animated"),
    path.resolve(process.cwd(), "..", "landing-page", "bg_animated"),
    path.resolve(process.cwd(), "frontend", "landing-page", "bg_animated"),
  ];

  for (const dir of candidates) {
    try {
      const stat = await fs.stat(dir);
      if (stat.isDirectory()) return dir;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ frame: string }> }
) {
  const { frame } = await context.params;

  if (!FRAME_FILENAME_PATTERN.test(frame)) {
    return NextResponse.json({ error: "Invalid frame requested" }, { status: 400 });
  }

  const framesDir = await resolveFramesDir();
  if (!framesDir) {
    return NextResponse.json({ error: "Animation frames directory not found" }, { status: 404 });
  }

  const filePath = path.join(framesDir, frame);
  try {
    const buffer = await fs.readFile(filePath);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(buffer.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Frame not found" }, { status: 404 });
  }
}
