import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import {
  decodeVaultId,
  getActiveVaultPath,
  resolveVaultPath,
} from "@/lib/vault";

const MIME_TYPES: Record<string, string> = {
  ".avif": "image/avif",
  ".bmp": "image/bmp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

function stripQueryAndHash(value: string) {
  const queryIndex = value.indexOf("?");
  const hashIndex = value.indexOf("#");
  const cutIndexes = [queryIndex, hashIndex].filter((index) => index >= 0);
  const cutIndex = cutIndexes.length > 0 ? Math.min(...cutIndexes) : -1;
  return cutIndex >= 0 ? value.slice(0, cutIndex) : value;
}

function normalizeMarkdownSrc(src: string) {
  let value = src.trim();
  if (value.startsWith("<") && value.endsWith(">")) {
    value = value.slice(1, -1).trim();
  }
  value = stripQueryAndHash(value).replace(/\\/g, "/");

  try {
    value = decodeURI(value);
  } catch {
    // Keep the original path if it contains a literal percent sign.
  }

  return value;
}

function isExternalOrSpecialSrc(src: string) {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(src);
}

export async function GET(request: NextRequest) {
  try {
    const vaultPath = await getActiveVaultPath();
    if (!vaultPath) {
      return NextResponse.json({ error: "No active vault" }, { status: 404 });
    }

    const fileId = request.nextUrl.searchParams.get("fileId");
    const src = request.nextUrl.searchParams.get("src");
    if (!fileId || !src) {
      return NextResponse.json({ error: "fileId and src are required" }, { status: 400 });
    }

    const fileRelative = decodeVaultId(fileId, "file");
    if (!fileRelative) {
      return NextResponse.json({ error: "Invalid file id" }, { status: 400 });
    }

    const imageSrc = normalizeMarkdownSrc(src);
    if (!imageSrc || imageSrc.includes("\0") || isExternalOrSpecialSrc(imageSrc)) {
      return NextResponse.json({ error: "Invalid image source" }, { status: 400 });
    }

    const baseDir = path.posix.dirname(fileRelative);
    const imageRelative = imageSrc.startsWith("/")
      ? imageSrc.slice(1)
      : path.posix.normalize(path.posix.join(baseDir === "." ? "" : baseDir, imageSrc));

    const imagePath = resolveVaultPath(vaultPath, imageRelative);
    const stat = await fs.stat(imagePath);
    if (!stat.isFile()) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    const ext = path.extname(imagePath).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? "application/octet-stream";
    const data = await fs.readFile(imagePath);

    return new NextResponse(data, {
      headers: {
        "Cache-Control": "private, max-age=60",
        "Content-Disposition": `inline; filename="${encodeURIComponent(path.basename(imagePath))}"`,
        "Content-Type": contentType,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Path escapes active vault") {
      return NextResponse.json({ error: "Image path escapes active vault" }, { status: 400 });
    }
    console.error("Error reading vault asset:", error);
    return NextResponse.json({ error: "Failed to read image" }, { status: 404 });
  }
}
