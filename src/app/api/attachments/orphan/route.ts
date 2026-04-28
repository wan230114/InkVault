import { NextResponse } from "next/server";
import { unlinkSync, existsSync } from "fs";
import path from "path";

// DELETE /api/attachments/orphan — delete an orphan file from disk
export async function DELETE(request: Request) {
  try {
    const { filePath } = await request.json();

    if (!filePath || !filePath.startsWith("/")) {
      return NextResponse.json({ error: "Invalid file path" }, { status: 400 });
    }

    // Build full path - filePath is like /Notes/.assets/image.png or /.assets/image.png
    const fullPath = path.join(process.cwd(), "public", filePath.substring(1));
    const publicDir = path.join(process.cwd(), "public");

    // Security: only allow deleting within public directory
    if (!fullPath.startsWith(publicDir)) {
      return NextResponse.json({ error: "Path traversal not allowed" }, { status: 403 });
    }

    // Also verify it's in an assets directory (supports both .assets and assets)
    if (!filePath.includes("/assets/") && !filePath.includes("/.assets/")) {
      return NextResponse.json({ error: "Can only delete files in assets directories" }, { status: 400 });
    }

    if (!existsSync(fullPath)) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    unlinkSync(fullPath);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting orphan file:", error);
    return NextResponse.json({ error: "Failed to delete file" }, { status: 500 });
  }
}
