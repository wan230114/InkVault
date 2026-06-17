import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { promises as fs } from "fs";
import path from "path";
import {
  decodeVaultId,
  encodeVaultId,
  getActiveVaultPath,
  isVaultId,
  resolveVaultPath,
} from "@/lib/vault";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== "string") {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const vaultPath = await getActiveVaultPath();
    if (vaultPath && isVaultId(id)) {
      const relative = decodeVaultId(id, "folder");
      if (!relative) {
        return NextResponse.json({ error: "Folder not found" }, { status: 404 });
      }
      const currentPath = resolveVaultPath(vaultPath, relative);
      const targetPath = resolveVaultPath(vaultPath, path.join(path.relative(vaultPath, path.dirname(currentPath)), name));
      await fs.rename(currentPath, targetPath);
      const stat = await fs.stat(targetPath);
      const newRelative = path.relative(vaultPath, targetPath).split(path.sep).join("/");
      return NextResponse.json({
        id: encodeVaultId("folder", newRelative),
        name,
        parentId: null,
        children: [],
        createdAt: stat.birthtime.toISOString(),
        updatedAt: stat.mtime.toISOString(),
      });
    }

    const folder = await db.folder.update({
      where: { id },
      data: { name },
    });

    return NextResponse.json(folder);
  } catch (error) {
    console.error("Error renaming folder:", error);
    return NextResponse.json({ error: "Failed to rename folder" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const vaultPath = await getActiveVaultPath();
    if (vaultPath && isVaultId(id)) {
      const relative = decodeVaultId(id, "folder");
      if (!relative) {
        return NextResponse.json({ error: "Folder not found" }, { status: 404 });
      }
      await fs.rm(resolveVaultPath(vaultPath, relative), { recursive: true, force: true });
      return NextResponse.json({ success: true });
    }

    // Get all files in this folder (recursively)
    const getAllFilesInFolder = async (folderId: string): Promise<string[]> => {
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
        fileIds = fileIds.concat(await getAllFilesInFolder(child.id));
      }
      return fileIds;
    };

    const fileIds = await getAllFilesInFolder(id);

    // Delete all attachments for files in this folder
    for (const fileId of fileIds) {
      const attachments = await db.attachment.findMany({
        where: { markdownFileId: fileId },
      });
      for (const att of attachments) {
        try {
          const fsModule = await import("fs");
          const pathModule = await import("path");
          const fullPath = pathModule.join(process.cwd(), "public", att.filePath);
          if (fsModule.existsSync(fullPath)) {
            fsModule.unlinkSync(fullPath);
          }
        } catch (e) {
          console.warn("Could not delete attachment file:", e);
        }
      }
      await db.attachment.deleteMany({ where: { markdownFileId: fileId } });
    }

    // Delete the folder (cascade will handle children)
    await db.folder.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting folder:", error);
    return NextResponse.json({ error: "Failed to delete folder" }, { status: 500 });
  }
}
