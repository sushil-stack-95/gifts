import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const purposeRaw = String(formData.get("purpose") || "customizer").toLowerCase();
    const purpose =
      purposeRaw === "damage" ? "damage" : purposeRaw === "print" ? "print" : "customizer";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const ext = ALLOWED_MIME_TO_EXT[file.type.toLowerCase()];
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported file format. Please upload PNG, JPG, WEBP, or SVG." },
        { status: 400 }
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 10 MB limit. Please upload a smaller high-resolution image." },
        { status: 413 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });

    const safeFileName = `${purpose}-${crypto.randomUUID()}.${ext}`;
    const destPath = path.join(uploadsDir, safeFileName);
    await fs.writeFile(destPath, buffer);

    return NextResponse.json({
      url: `/uploads/${safeFileName}`,
      fileName: safeFileName,
      sizeBytes: file.size,
      mimeType: file.type,
    });
  } catch {
    return NextResponse.json({ error: "Failed to store uploaded image." }, { status: 500 });
  }
}
