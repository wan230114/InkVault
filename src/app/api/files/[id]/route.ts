import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { promises as fs } from "fs";
import path from "path";
import {
  decodeVaultId,
  encodeVaultId,
  getActiveVaultPath,
  getVaultFile,
  isVaultId,
  resolveVaultPath,
} from "@/lib/vault";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const vaultPath = await getActiveVaultPath();
    if (vaultPath && isVaultId(id)) {
      const file = await getVaultFile(vaultPath, id);
      if (!file) {
        return NextResponse.json({ error: "File not found" }, { status: 404 });
      }
      return NextResponse.json(file);
    }

    const file = await db.markdownFile.findUnique({
      where: { id },
      include: {
        folder: {
          select: { id: true, name: true, parentId: true },
        },
        attachments: true,
      },
    });

    if (!file) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    return NextResponse.json(file);
  } catch (error) {
    console.error("Error fetching file:", error);
    return NextResponse.json({ error: "Failed to fetch file" }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, content, folderId } = body;

    const vaultPath = await getActiveVaultPath();
    if (vaultPath && isVaultId(id)) {
      const relative = decodeVaultId(id, "file");
      if (!relative) {
        return NextResponse.json({ error: "File not found" }, { status: 404 });
      }

      const currentPath = resolveVaultPath(vaultPath, relative);
      let targetPath = currentPath;

      if (folderId !== undefined) {
        const folderRelative = folderId ? decodeVaultId(folderId, "folder") : null;
        const targetDir = folderRelative ? resolveVaultPath(vaultPath, folderRelative) : vaultPath;
        targetPath = resolveVaultPath(vaultPath, path.join(path.relative(vaultPath, targetDir), path.basename(targetPath)));
      }

      if (name !== undefined) {
        const fileName = name.endsWith(".md") || name.endsWith(".markdown") ? name : `${name}.md`;
        targetPath = resolveVaultPath(vaultPath, path.join(path.relative(vaultPath, path.dirname(targetPath)), fileName));
      }

      if (targetPath !== currentPath) {
        await fs.mkdir(path.dirname(targetPath), { recursive: true });
        await fs.rename(currentPath, targetPath);
      }

      if (content !== undefined) {
        await fs.writeFile(targetPath, content, "utf8");
      }

      const newRelative = path.relative(vaultPath, targetPath).split(path.sep).join("/");
      const file = await getVaultFile(vaultPath, encodeVaultId("file", newRelative));
      return NextResponse.json(file);
    }

    const existing = await db.markdownFile.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const updateData: any = {};
    if (name !== undefined) {
      updateData.name = name.endsWith(".md") ? name : `${name}.md`;
    }
    if (content !== undefined) {
      updateData.content = content;
    }
    if (folderId !== undefined) {
      updateData.folderId = folderId || null;
    }

    const file = await db.markdownFile.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(file);
  } catch (error) {
    console.error("Error updating file:", error);
    return NextResponse.json({ error: "Failed to update file" }, { status: 500 });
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
      const relative = decodeVaultId(id, "file");
      if (!relative) {
        return NextResponse.json({ error: "File not found" }, { status: 404 });
      }
      await fs.unlink(resolveVaultPath(vaultPath, relative));
      return NextResponse.json({ success: true });
    }

    // Delete attachments and their files
    const attachments = await db.attachment.findMany({
      where: { markdownFileId: id },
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

    await db.attachment.deleteMany({ where: { markdownFileId: id } });
    await db.markdownFile.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting file:", error);
    return NextResponse.json({ error: "Failed to delete file" }, { status: 500 });
  }
}
