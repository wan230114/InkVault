import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { readdirSync, statSync, existsSync } from "fs";
import path from "path";

// Helper: build folder path from folderId
async function getFolderPath(folderId: string | null): Promise<string> {
  if (!folderId) return "";
  const segments: string[] = [];
  let currentId: string | null = folderId;
  while (currentId) {
    const folder = await db.folder.findUnique({ where: { id: currentId } });
    if (!folder) break;
    segments.unshift(folder.name);
    currentId = folder.parentId;
  }
  return segments.join("/");
}

// GET /api/attachments?fileId=xxx — list attachments for a specific file
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const fileId = searchParams.get("fileId");

    if (!fileId) {
      return NextResponse.json({ error: "fileId is required" }, { status: 400 });
    }

    const attachments = await db.attachment.findMany({
      where: { markdownFileId: fileId },
      orderBy: { createdAt: "desc" },
    });

    // Get the file's folder and basename to determine the assets directory
    const mdFile = await db.markdownFile.findUnique({
      where: { id: fileId },
      select: { folderId: true, name: true },
    });

    const folderPath = mdFile?.folderId ? await getFolderPath(mdFile.folderId) : "";
    const mdBaseName = mdFile ? path.basename(mdFile.name, path.extname(mdFile.name)) || "untitled" : "untitled";

    // New per-file asset dir: public/{folderPath}/assets/{mdBaseName}/
    const assetDir = folderPath
      ? path.join(process.cwd(), "public", folderPath, "assets", mdBaseName)
      : path.join(process.cwd(), "public", "assets", mdBaseName);

    // Scan the asset directory for any files not in DB (orphans)
    let orphanFiles: Array<{ fileName: string; filePath: string; fileSize: number }> = [];
    try {
      if (existsSync(assetDir)) {
        const files = readdirSync(assetDir);
        const urlPrefix = folderPath
          ? `/${folderPath}/assets/${mdBaseName}/`
          : `/assets/${mdBaseName}/`;
        const dbPaths = new Set(attachments.map((a) => a.filePath));

        for (const file of files) {
          const fullPath = path.join(assetDir, file);
          const stat = statSync(fullPath);
          if (stat.isFile()) {
            const url = `${urlPrefix}${file}`;
            if (!dbPaths.has(url)) {
              orphanFiles.push({
                fileName: file,
                filePath: url,
                fileSize: stat.size,
              });
            }
          }
        }
      }
    } catch {
      // asset directory may not exist yet
    }

    return NextResponse.json({ attachments, orphanFiles });
  } catch (error) {
    console.error("Error listing attachments:", error);
    return NextResponse.json({ error: "Failed to list attachments" }, { status: 500 });
  }
}
