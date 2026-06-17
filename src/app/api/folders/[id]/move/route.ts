import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import * as fsPromises from "fs/promises";
import path from "path";
import {
  decodeVaultId,
  getActiveVaultPath,
  isVaultId,
  resolveVaultPath,
} from "@/lib/vault";

// Helper: get full folder path
async function getFolderPath(folderId: string | null): Promise<string> {
  if (!folderId) return "";
  const parts: string[] = [];
  let currentId: string | null = folderId;
  const maxDepth = 50;
  let depth = 0;
  while (currentId && depth < maxDepth) {
    const folder = await db.folder.findUnique({ where: { id: currentId } });
    if (!folder) break;
    parts.unshift(folder.name);
    currentId = folder.parentId;
    depth++;
  }
  return parts.join("/");
}

// Helper: get all file IDs in a folder recursively
async function getAllFileIdsInFolder(folderId: string): Promise<string[]> {
  const files = await db.markdownFile.findMany({
    where: { folderId },
    select: { id: true },
  });
  const childFolders = await db.folder.findMany({
    where: { parentId: folderId },
    select: { id: true },
  });
  let fileIds = files.map((f) => f.id);
  for (const child of childFolders) {
    fileIds = fileIds.concat(await getAllFileIdsInFolder(child.id));
  }
  return fileIds;
}

// Helper: get file name without extension
function getBaseName(fileName: string): string {
  const lastDot = fileName.lastIndexOf(".");
  return lastDot > 0 ? fileName.substring(0, lastDot) : fileName;
}

// Helper: move attachments for a file and update markdown content
async function moveFileAttachments(
  fileId: string,
  oldFolderPath: string,
  newFolderPath: string,
  fileName: string
): Promise<string> {
  const fs = await import("fs");
  const path = await import("path");

  const file = await db.markdownFile.findUnique({
    where: { id: fileId },
    include: { attachments: true },
  });

  if (!file) return "";

  const baseName = getBaseName(fileName);
  const oldAttDir = path.join("uploads", oldFolderPath, "assets", baseName);
  const newAttDir = path.join("uploads", newFolderPath, "assets", baseName);

  let content = file.content;

  for (const att of file.attachments) {
    const oldFullPath = path.join(process.cwd(), "public", att.filePath);
    const newFilePath = att.filePath.replace(oldAttDir, newAttDir);
    const newFullPath = path.join(process.cwd(), "public", newFilePath);

    try {
      // Ensure new directory exists
      const newDir = path.dirname(newFullPath);
      if (!fs.existsSync(newDir)) {
        fs.mkdirSync(newDir, { recursive: true });
      }

      if (fs.existsSync(oldFullPath)) {
        fs.renameSync(oldFullPath, newFullPath);
      }

      // Update attachment record
      await db.attachment.update({
        where: { id: att.id },
        data: { filePath: newFilePath },
      });

      // Update markdown content
      content = content.replaceAll(`(${att.filePath})`, `(${newFilePath})`);
    } catch (e) {
      console.warn("Could not move attachment:", e);
    }
  }

  // Update file content
  await db.markdownFile.update({
    where: { id: fileId },
    data: { content },
  });

  return content;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { parentId } = body;

    const vaultPath = await getActiveVaultPath();
    if (vaultPath && isVaultId(id)) {
      const relative = decodeVaultId(id, "folder");
      if (!relative) {
        return NextResponse.json({ error: "Folder not found" }, { status: 404 });
      }
      const currentPath = resolveVaultPath(vaultPath, relative);
      const parentRelative = parentId ? decodeVaultId(parentId, "folder") : null;
      const targetParent = parentRelative ? resolveVaultPath(vaultPath, parentRelative) : vaultPath;
      const targetPath = resolveVaultPath(vaultPath, path.join(path.relative(vaultPath, targetParent), path.basename(currentPath)));

      if (targetPath.startsWith(currentPath + path.sep)) {
        return NextResponse.json(
          { error: "Cannot move folder into its own subtree" },
          { status: 400 }
        );
      }

      await fsPromises.mkdir(path.dirname(targetPath), { recursive: true });
      await fsPromises.rename(currentPath, targetPath);
      return NextResponse.json({ success: true });
    }

    const folder = await db.folder.findUnique({ where: { id } });
    if (!folder) {
      return NextResponse.json({ error: "Folder not found" }, { status: 404 });
    }

    // Get old folder path
    const oldFolderPath = await getFolderPath(folder.parentId);

    // Check for circular reference (can't move into own subtree)
    if (parentId) {
      let checkId: string | null = parentId;
      const maxDepth = 50;
      let depth = 0;
      while (checkId && depth < maxDepth) {
        if (checkId === id) {
          return NextResponse.json(
            { error: "Cannot move folder into its own subtree" },
            { status: 400 }
          );
        }
        const check = await db.folder.findUnique({
          where: { id: checkId },
          select: { parentId: true },
        });
        checkId = check?.parentId || null;
        depth++;
      }
    }

    // Update the folder
    await db.folder.update({
      where: { id },
      data: { parentId: parentId || null },
    });

    // Get new folder path
    const newFolderPath = await getFolderPath(parentId || null);

    // Move all files' attachments
    const fileIds = await getAllFileIdsInFolder(id);
    for (const fileId of fileIds) {
      const file = await db.markdownFile.findUnique({ where: { id: fileId } });
      if (file) {
        await moveFileAttachments(fileId, oldFolderPath, newFolderPath, file.name);
      }
    }

    // Clean up old empty directories
    try {
      const fs = await import("fs");
      const pathModule = await import("path");
      const oldDir = pathModule.join(process.cwd(), "public", "uploads", oldFolderPath);
      if (oldDir && fs.existsSync(oldDir)) {
        fs.rmSync(oldDir, { recursive: true, force: true });
      }
    } catch (e) {
      console.warn("Could not clean up old directory:", e);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error moving folder:", error);
    return NextResponse.json({ error: "Failed to move folder" }, { status: 500 });
  }
}
