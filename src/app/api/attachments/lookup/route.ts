import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET /api/attachments/lookup?filePath=/Notes/.assets/image.png&fileId=xxx
// Look up an attachment by its file path, scoped to a specific markdown file
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const filePath = searchParams.get("filePath");
    const fileId = searchParams.get("fileId");

    if (!filePath) {
      return NextResponse.json({ error: "filePath is required" }, { status: 400 });
    }

    const where: any = { filePath };
    if (fileId) {
      where.markdownFileId = fileId;
    }

    // First try exact match
    let attachment = await db.attachment.findFirst({ where });

    // If not found, try matching by just the filename (handles legacy paths)
    if (!attachment && filePath) {
      const fileName = filePath.split("/").pop();
      if (fileName) {
        attachment = await db.attachment.findFirst({
          where: {
            filePath: { endsWith: fileName },
            ...(fileId ? { markdownFileId: fileId } : {}),
          },
        });
      }
    }

    if (!attachment) {
      return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
    }

    return NextResponse.json(attachment);
  } catch (error) {
    console.error("Error looking up attachment:", error);
    return NextResponse.json({ error: "Failed to lookup attachment" }, { status: 500 });
  }
}
