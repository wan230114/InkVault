import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { writeFile, mkdir, readdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";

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

function generateUniqueFileName(dir: string, fileName: string): string {
  const ext = path.extname(fileName);
  const name = path.basename(fileName, ext);
  let newPath = path.join(dir, `${name}${ext}`);
  let counter = 1;
  while (existsSync(newPath)) {
    newPath = path.join(dir, `${name}-${counter}${ext}`);
    counter++;
  }
  return path.basename(newPath);
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const fileId = formData.get("fileId") as string | null;

    if (!file || !fileId) {
      return NextResponse.json(
        { error: "File and fileId are required" },
        { status: 400 }
      );
    }

    // Get the markdown file
    const markdownFile = await db.markdownFile.findUnique({
      where: { id: fileId },
    });

    if (!markdownFile) {
      return NextResponse.json({ error: "Markdown file not found" }, { status: 404 });
    }

    // Compute attachment folder path
    const folderPath = await getFolderPath(markdownFile.folderId);
    const baseName = getBaseName(markdownFile.name);
    const attDir = path.join("uploads", folderPath, `${baseName}.assets`);

    // Ensure directory exists
    const fullDir = path.join(process.cwd(), "public", attDir);
    await mkdir(fullDir, { recursive: true });

    // Generate unique file name
    const uniqueFileName = generateUniqueFileName(fullDir, file.name);
    const filePath = path.join(attDir, uniqueFileName);
    const fullPath = path.join(process.cwd(), "public", filePath);

    // Save file
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(fullPath, buffer);

    // Create attachment record
    const attachment = await db.attachment.create({
      data: {
        fileName: uniqueFileName,
        filePath,
        fileSize: file.size,
        mimeType: file.type || "application/octet-stream",
        markdownFileId: fileId,
      },
    });

    // Return the markdown link
    const mdLink = `![${file.name}](${filePath})`;

    return NextResponse.json({
      attachment,
      mdLink,
    }, { status: 201 });
  } catch (error) {
    console.error("Error uploading file:", error);
    return NextResponse.json({ error: "Failed to upload file" }, { status: 500 });
  }
}
