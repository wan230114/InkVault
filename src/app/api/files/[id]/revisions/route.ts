import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);

    // Time filtering: `since` as ISO date string or timestamp
    const since = searchParams.get("since");
    // Pagination: `limit` (default 30, max 100), `offset` (default 0)
    const limitParam = searchParams.get("limit");
    const offsetParam = searchParams.get("offset");
    const limit = Math.min(Math.max(parseInt(limitParam || "30", 10) || 30, 1), 100);
    const offset = Math.max(parseInt(offsetParam || "0", 10) || 0, 0);

    // Build the where clause
    const where: Record<string, unknown> = { fileId: id };
    if (since) {
      const sinceDate = new Date(since);
      if (!isNaN(sinceDate.getTime())) {
        where.createdAt = { gte: sinceDate };
      }
    }

    const [revisions, total] = await Promise.all([
      db.fileRevision.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: offset,
        select: {
          id: true,
          content: true,
          createdAt: true,
        },
      }),
      db.fileRevision.count({ where }),
    ]);

    return NextResponse.json({
      data: revisions,
      total,
      limit,
      offset,
      hasMore: offset + revisions.length < total,
    });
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

    // Rate limiting: check if we should skip this revision
    const lastRevision = await db.fileRevision.findFirst({
      where: { fileId: id },
      orderBy: { createdAt: "desc" },
      select: {
        content: true,
        createdAt: true,
      },
    });

    if (lastRevision) {
      const lastCreatedAt = new Date(lastRevision.createdAt).getTime();
      const now = Date.now();
      const timeSinceLastMs = now - lastCreatedAt;
      const sixtySeconds = 60 * 1000;

      // Calculate content change percentage using line-level diff
      const oldLines = new Set(lastRevision.content.split("\n"));
      const newLines = new Set(content.split("\n"));

      let changedLines = 0;
      // Lines in new but not in old (added)
      for (const line of newLines) {
        if (!oldLines.has(line)) changedLines++;
      }
      // Lines in old but not in new (removed)
      for (const line of oldLines) {
        if (!newLines.has(line)) changedLines++;
      }

      const totalUniqueLines = new Set([...lastRevision.content.split("\n"), ...content.split("\n")]).size;
      const changePercent = totalUniqueLines > 0 ? (changedLines / totalUniqueLines) * 100 : 0;

      // Skip revision if: less than 60 seconds since last revision AND change is under 10%
      if (timeSinceLastMs < sixtySeconds && changePercent < 10) {
        return NextResponse.json({
          skipped: true,
          reason: "rate_limited",
          message: "Revision skipped: too soon since last save and change is under 10%",
          changePercent: Math.round(changePercent * 100) / 100,
          timeSinceLastSec: Math.round(timeSinceLastMs / 1000),
        });
      }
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
