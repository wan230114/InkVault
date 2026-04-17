import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const revisions = await db.fileRevision.findMany({
      where: { fileId: id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        content: true,
        createdAt: true,
      },
    });
    return NextResponse.json(revisions);
  } catch (error) {
    console.error("Failed to fetch revisions:", error);
    return NextResponse.json({ error: "Failed to fetch revisions" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { content } = body;

    if (typeof content !== "string") {
      return NextResponse.json({ error: "Content is required" }, { status: 400 });
    }

    const revision = await db.fileRevision.create({
      data: {
        content,
        fileId: id,
      },
    });

    return NextResponse.json(revision, { status: 201 });
  } catch (error) {
    console.error("Failed to create revision:", error);
    return NextResponse.json({ error: "Failed to create revision" }, { status: 500 });
  }
}
