import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import * as vaultFs from "fs/promises";
import vaultPathModule from "path";
import {
  decodeVaultId,
  encodeVaultId,
  getActiveVaultPath,
  getVaultFile,
  isVaultId,
  resolveVaultPath,
} from "@/lib/vault";

// Helper: get full folder path
async function getFolderPath(folderId: string | null): Promise<string> {
  if (!folderId) return "";
  const parts: string[] = [];
  let currentId: string | null = folderId;
  let depth = 0;
  while (currentId && depth < 50) {
    const folder = await db.folder.findUnique({ where: { id: currentId } });
    if (!folder) break;
    parts.unshift(folder.name);
    currentId = folder.parentId;
    depth++;
  }
  return parts.join("/");
}

function getBaseName(fileName: string): string {
  const lastDot = fileName.lastIndexOf(".");
  return lastDot > 0 ? fileName.substring(0, lastDot) : fileName;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { folderId } = body;

    const vaultPath = await getActiveVaultPath();
    if (vaultPath && isVaultId(id)) {
      const relative = decodeVaultId(id, "file");
      if (!relative) {
        return NextResponse.json({ error: "File not found" }, { status: 404 });
      }
      const currentPath = resolveVaultPath(vaultPath, relative);
      const folderRelative = folderId ? decodeVaultId(folderId, "folder") : null;
      const targetDir = folderRelative ? resolveVaultPath(vaultPath, folderRelative) : vaultPath;
      const targetPath = resolveVaultPath(
        vaultPath,
        vaultPathModule.join(
          vaultPathModule.relative(vaultPath, targetDir),
          vaultPathModule.basename(currentPath)
        )
      );
      await vaultFs.mkdir(vaultPathModule.dirname(targetPath), { recursive: true });
      await vaultFs.rename(currentPath, targetPath);
      const newRelative = vaultPathModule.relative(vaultPath, targetPath).split(vaultPathModule.sep).join("/");
      const file = await getVaultFile(vaultPath, encodeVaultId("file", newRelative));
      return NextResponse.json(file);
    }

    const file = await db.markdownFile.findUnique({
      where: { id },
      include: { attachments: true },
    });

    if (!file) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const fs = await import("fs");
    const path = await import("path");

    const baseName = getBaseName(file.name);
    const oldFolderPath = await getFolderPath(file.folderId);
    const newFolderPath = await getFolderPath(folderId || null);

    const oldAttDir = path.join("uploads", oldFolderPath, "assets", baseName);
    const newAttDir = path.join("uploads", newFolderPath, "assets", baseName);

    let content = file.content;

    // Move each attachment
    for (const att of file.attachments) {
      const oldFullPath = path.join(process.cwd(), "public", att.filePath);
      const newFilePath = att.filePath.replace(oldAttDir, newAttDir);
      const newFullPath = path.join(process.cwd(), "public", newFilePath);

      try {
        const newDir = path.dirname(newFullPath);
        if (!fs.existsSync(newDir)) {
          fs.mkdirSync(newDir, { recursive: true });
        }

        if (fs.existsSync(oldFullPath)) {
          fs.renameSync(oldFullPath, newFullPath);
        }

        await db.attachment.update({
          where: { id: att.id },
          data: { filePath: newFilePath },
        });

        // Update markdown content - replace old path with new path
        content = content.replaceAll(`(${att.filePath})`, `(${newFilePath})`);
      } catch (e) {
        console.warn("Could not move attachment:", e);
      }
    }

    // Update file
    const updatedFile = await db.markdownFile.update({
      where: { id },
      data: {
        folderId: folderId || null,
        content,
      },
    });

    // Clean up old empty directory
    try {
      const oldDir = path.join(process.cwd(), "public", oldAttDir);
      if (fs.existsSync(oldDir)) {
        fs.rmSync(oldDir, { recursive: true, force: true });
      }
      // Also try to clean up parent dirs if empty
      const oldParent = path.join(process.cwd(), "public", "uploads", oldFolderPath);
      if (oldFolderPath && fs.existsSync(oldParent)) {
        const remaining = fs.readdirSync(oldParent);
        if (remaining.length === 0) {
          fs.rmdirSync(oldParent);
        }
      }
    } catch (e) {
      console.warn("Could not clean up old directory:", e);
    }

    return NextResponse.json(updatedFile);
  } catch (error) {
    console.error("Error moving file:", error);
    return NextResponse.json({ error: "Failed to move file" }, { status: 500 });
  }
}
