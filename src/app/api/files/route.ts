import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { buildVaultTree, createVaultFile, getActiveVaultPath } from "@/lib/vault";

export async function GET() {
  try {
    const vaultPath = await getActiveVaultPath();
    if (vaultPath) {
      const { files } = await buildVaultTree(vaultPath);
      return NextResponse.json(files);
    }

    const files = await db.markdownFile.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        folder: {
          select: { id: true, name: true, parentId: true },
        },
      },
    });
    return NextResponse.json(files);
  } catch (error) {
    console.error("Error fetching files:", error);
    return NextResponse.json({ error: "Failed to fetch files" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, folderId, content } = body;

    if (!name || typeof name !== "string") {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const vaultPath = await getActiveVaultPath();
    if (vaultPath) {
      const file = await createVaultFile(vaultPath, name, folderId || null, content || "");
      return NextResponse.json(file, { status: 201 });
    }

    // Ensure .md extension
    const fileName = name.endsWith(".md") ? name : `${name}.md`;

    const file = await db.markdownFile.create({
      data: {
        name: fileName,
        content: content || "",
        folderId: folderId || null,
      },
    });

    return NextResponse.json(file, { status: 201 });
  } catch (error) {
    console.error("Error creating file:", error);
    return NextResponse.json({ error: "Failed to create file" }, { status: 500 });
  }
}
