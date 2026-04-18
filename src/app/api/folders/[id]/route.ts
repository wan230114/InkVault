import { NextResponse } from "next/server";
import { db } from "@/lib/db";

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
          const fs = await import("fs");
          const path = await import("path");
          const fullPath = path.join(process.cwd(), "public", att.filePath);
          if (fs.existsSync(fullPath)) {
            fs.unlinkSync(fullPath);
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
