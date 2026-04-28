import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cp, mkdir, unlink, stat } from "fs/promises";
import path from "path";
import { existsSync } from "fs";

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

// POST /api/attachments/migrate - Migrate old attachments to new folder-based structure
// This is a one-time migration: moves files from /public/uploads/ and /public/asset/
// to /public/{folderPath}/.assets/ and updates DB records + markdown content
export async function POST(request: Request) {
  try {
    const attachments = await db.attachment.findMany({
      include: {
        markdownFile: {
          select: { id: true, folderId: true, content: true },
        },
      },
    });

    let migrated = 0;
    let skipped = 0;
    let errors = 0;

    for (const attachment of attachments) {
      const filePath = attachment.filePath;

      // Skip if already in new format (.assets/ path)
      if (filePath.includes("/.assets/")) {
        skipped++;
        continue;
      }

      // Determine source file location
      let sourceFile: string;
      let fileName: string;

      if (filePath.startsWith("/public/uploads/")) {
        fileName = filePath.substring("/public/uploads/".length);
        sourceFile = path.join(process.cwd(), "public", "uploads", fileName);
      } else if (filePath.startsWith("/asset/")) {
        fileName = filePath.substring("/asset/".length);
        sourceFile = path.join(process.cwd(), "public", "asset", fileName);
      } else if (filePath.startsWith("/")) {
        fileName = filePath.split("/").pop() || "";
        sourceFile = path.join(process.cwd(), "public", filePath.substring(1));
      } else {
        skipped++;
        continue;
      }

      // Check if source file exists
      if (!existsSync(sourceFile)) {
        console.warn(`Migration: source file not found: ${sourceFile}`);
        errors++;
        continue;
      }

      // Build destination path based on the markdown file's folder
      const folderPath = await getFolderPath(attachment.markdownFile.folderId);
      const destDir = folderPath
        ? path.join(process.cwd(), "public", folderPath, ".assets")
        : path.join(process.cwd(), "public", ".assets");

      await mkdir(destDir, { recursive: true });
      const destFile = path.join(destDir, fileName);

      // Copy file to new location
      try {
        await cp(sourceFile, destFile);
      } catch (err) {
        console.error(`Migration: failed to copy ${sourceFile} to ${destFile}:`, err);
        errors++;
        continue;
      }

      // Update database record
      const newUrlPrefix = folderPath
        ? `/${folderPath}/.assets/`
        : `/.assets/`;
      const newFilePath = `${newUrlPrefix}${fileName}`;

      await db.attachment.update({
        where: { id: attachment.id },
        data: { filePath: newFilePath },
      });

      // Update markdown content: replace old path with new relative path
      const content = attachment.markdownFile.content;
      let updatedContent = content;

      // Replace old paths with new relative path
      const newRelativePath = `.assets/${fileName}`;

      // Pattern: ![alt](/public/uploads/xxx.png) or ![alt](/asset/xxx.png)
      const oldPatterns = [
        `/public/uploads/${fileName}`,
        `/asset/${fileName}`,
        `./asset/${fileName}`,
      ];

      for (const oldPath of oldPatterns) {
        updatedContent = updatedContent.replace(
          new RegExp(`!\\[[^\\]]*\\]\\(${oldPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\)`, "g"),
          `![${attachment.fileName}](${newRelativePath})`
        );
      }

      if (updatedContent !== content) {
        await db.markdownFile.update({
          where: { id: attachment.markdownFile.id },
          data: { content: updatedContent },
        });
      }

      migrated++;
    }

    return NextResponse.json({
      success: true,
      migrated,
      skipped,
      errors,
      total: attachments.length,
    });
  } catch (error) {
    console.error("Migration error:", error);
    return NextResponse.json({ error: "Migration failed" }, { status: 500 });
  }
}
