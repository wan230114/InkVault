import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/files/[id]/revisions/cleanup
 *
 * Cleanup strategy:
 * - Keep ALL revisions from the last 30 days
 * - For older revisions (beyond 30 days), keep only 1 per month (the last one of each month)
 * - Delete everything else
 *
 * Returns: { deleted: number, kept: number }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Fetch all revisions ordered by createdAt desc
    const allRevisions = await db.fileRevision.findMany({
      where: { fileId: id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        createdAt: true,
      },
    });

    if (allRevisions.length === 0) {
      return NextResponse.json({ deleted: 0, kept: 0 });
    }

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Separate into recent (keep all) and old (keep 1 per month)
    const recentIds = new Set<string>();
    const oldRevisions: { id: string; year: number; month: number }[] = [];

    for (const rev of allRevisions) {
      const revDate = new Date(rev.createdAt);
      if (revDate >= thirtyDaysAgo) {
        // Keep all revisions from the last 30 days
        recentIds.add(rev.id);
      } else {
        // Group old revisions by year-month
        oldRevisions.push({
          id: rev.id,
          year: revDate.getFullYear(),
          month: revDate.getMonth(), // 0-indexed
        });
      }
    }

    // For old revisions, keep only the last one per month
    // Since allRevisions is sorted desc by createdAt, the first one we see for each month is the last one
    const keptOldIds = new Set<string>();
    const seenMonths = new Set<string>();

    for (const rev of oldRevisions) {
      const monthKey = `${rev.year}-${rev.month}`;
      if (!seenMonths.has(monthKey)) {
        seenMonths.add(monthKey);
        keptOldIds.add(rev.id);
      }
    }

    // All IDs to keep
    const keepIds = new Set([...recentIds, ...keptOldIds]);

    // IDs to delete
    const deleteIds = allRevisions
      .map((r) => r.id)
      .filter((id) => !keepIds.has(id));

    // Delete in batches to avoid issues with very large sets
    let deleted = 0;
    if (deleteIds.length > 0) {
      // Delete in batches of 100
      const batchSize = 100;
      for (let i = 0; i < deleteIds.length; i += batchSize) {
        const batch = deleteIds.slice(i, i + batchSize);
        const result = await db.fileRevision.deleteMany({
          where: { id: { in: batch } },
        });
        deleted += result.count;
      }
    }

    return NextResponse.json({
      deleted,
      kept: allRevisions.length - deleted,
    });
  } catch (error) {
    console.error("Failed to cleanup revisions:", error);
    return NextResponse.json({ error: "Failed to cleanup revisions" }, { status: 500 });
  }
}
