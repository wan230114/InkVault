import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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

    // Delete attachments and their files
    const attachments = await db.attachment.findMany({
      where: { markdownFileId: id },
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

    await db.attachment.deleteMany({ where: { markdownFileId: id } });
    await db.markdownFile.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting file:", error);
    return NextResponse.json({ error: "Failed to delete file" }, { status: 500 });
  }
}
