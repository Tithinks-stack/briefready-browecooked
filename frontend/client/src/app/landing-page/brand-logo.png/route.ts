import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

async function resolveLogoPath(): Promise<string | null> {
  const candidates = [
    path.resolve(process.cwd(), "..", "Landingpage", "logo.png"),
    path.resolve(process.cwd(), "frontend", "Landingpage", "logo.png"),
    path.resolve(process.cwd(), "..", "landing-page", "logo.png"),
    path.resolve(process.cwd(), "frontend", "landing-page", "logo.png"),
  ];

  for (const filePath of candidates) {
    try {
      const stat = await fs.stat(filePath);
      if (stat.isFile()) return filePath;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

export async function GET() {
  const logoPath = await resolveLogoPath();
  if (!logoPath) {
    return NextResponse.json({ error: "Logo not found" }, { status: 404 });
  }

  try {
    const buffer = await fs.readFile(logoPath);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Length": String(buffer.byteLength),
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to read logo" }, { status: 500 });
  }
}
