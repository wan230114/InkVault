import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { buildVaultTree, createVaultFolder, getActiveVaultPath } from "@/lib/vault";

// Helper to build folder tree
async function getFolderTree() {
  const folders = await db.folder.findMany({
    orderBy: { name: "asc" },
  });
  return folders;
}

function buildTree(folders: Awaited<ReturnType<typeof getFolderTree>>): any[] {
  const map = new Map<string, any>();
  const roots: any[] = [];

  for (const folder of folders) {
    map.set(folder.id, { ...folder, children: [] });
  }

  for (const folder of folders) {
    const node = map.get(folder.id)!;
    if (folder.parentId && map.has(folder.parentId)) {
      map.get(folder.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export async function GET() {
  try {
    const vaultPath = await getActiveVaultPath();
    if (vaultPath) {
      const { folders } = await buildVaultTree(vaultPath);
      return NextResponse.json(folders);
    }

    const folders = await getFolderTree();
    const tree = buildTree(folders);
    return NextResponse.json(tree);
  } catch (error) {
    console.error("Error fetching folders:", error);
    return NextResponse.json({ error: "Failed to fetch folders" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, parentId } = body;

    if (!name || typeof name !== "string") {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const vaultPath = await getActiveVaultPath();
    if (vaultPath) {
      const folder = await createVaultFolder(vaultPath, name, parentId || null);
      return NextResponse.json(folder, { status: 201 });
    }

    const folder = await db.folder.create({
      data: {
        name,
        parentId: parentId || null,
      },
    });

    return NextResponse.json(folder, { status: 201 });
  } catch (error) {
    console.error("Error creating folder:", error);
    return NextResponse.json({ error: "Failed to create folder" }, { status: 500 });
  }
}
