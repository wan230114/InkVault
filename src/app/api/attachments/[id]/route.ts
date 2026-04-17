import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { unlinkSync } from "fs";
import path from "path";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const attachment = await db.attachment.findUnique({
      where: { id },
    });

    if (!attachment) {
      return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
    }

    // Delete physical file
    try {
      const fullPath = path.join(process.cwd(), "public", attachment.filePath);
      unlinkSync(fullPath);
    } catch (e) {
      console.warn("Could not delete file:", e);
    }

    // Remove the reference from markdown content
    const mdFile = await db.markdownFile.findUnique({
      where: { id: attachment.markdownFileId },
    });

    if (mdFile) {
      let content = mdFile.content;
      // Remove all references to this file path in markdown
      content = content.replace(
        new RegExp(`!\\[[^\\]]*\\]\\(${escapeRegex(attachment.filePath)}\\)`, "g"),
        ""
      );
      content = content.replace(
        new RegExp(`\\[[^\\]]*\\]\\(${escapeRegex(attachment.filePath)}\\)`, "g"),
        ""
      );
      await db.markdownFile.update({
        where: { id: attachment.markdownFileId },
        data: { content },
      });
    }

    // Delete record
    await db.attachment.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting attachment:", error);
    return NextResponse.json({ error: "Failed to delete attachment" }, { status: 500 });
  }
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
