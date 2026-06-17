import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { buildVaultTree, getActiveVaultPath, getVaultFile } from "@/lib/vault";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query } = body;

    if (!query || typeof query !== "string" || query.trim().length === 0) {
      return NextResponse.json({ error: "Query is required" }, { status: 400 });
    }

    const searchQuery = query.trim().toLowerCase();
    const limit = 50;

    const vaultPath = await getActiveVaultPath();
    const files = vaultPath
      ? await Promise.all(
          (await buildVaultTree(vaultPath)).files.map(async (file) => {
            const withContent = await getVaultFile(vaultPath, file.id);
            return {
              id: file.id,
              name: file.name,
              content: withContent?.content || "",
              folder: file.folder,
            };
          })
        )
      : await db.markdownFile.findMany({
          select: {
            id: true,
            name: true,
            content: true,
            folder: {
              select: {
                name: true,
              },
            },
          },
        });

    // Search through file content
    const results: Array<{
      fileId: string;
      fileName: string;
      folderName: string | null;
      matches: Array<{
        lineNumber: number;
        lineContent: string;
        contextBefore: string[];
        contextAfter: string[];
      }>;
    }> = [];

    for (const file of files) {
      if (!file.content) continue;

      const lines = file.content.split("\n");
      const matches: Array<{
        lineNumber: number;
        lineContent: string;
        contextBefore: string[];
        contextAfter: string[];
      }> = [];

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.toLowerCase().includes(searchQuery)) {
          const contextBefore: string[] = [];
          const contextAfter: string[] = [];

          // 2 lines before
          for (let j = Math.max(0, i - 2); j < i; j++) {
            contextBefore.push(lines[j]);
          }

          // 2 lines after
          for (let j = i + 1; j < Math.min(lines.length, i + 3); j++) {
            contextAfter.push(lines[j]);
          }

          matches.push({
            lineNumber: i + 1,
            lineContent: line,
            contextBefore,
            contextAfter,
          });

          if (matches.length + results.reduce((sum, r) => sum + r.matches.length, 0) >= limit) {
            break;
          }
        }
      }

      if (matches.length > 0) {
        results.push({
          fileId: file.id,
          fileName: file.name,
          folderName: file.folder?.name || null,
          matches,
        });
      }

      if (results.reduce((sum, r) => sum + r.matches.length, 0) >= limit) {
        break;
      }
    }

    // Sort: more matches first
    results.sort((a, b) => b.matches.length - a.matches.length);

    return NextResponse.json({ results, query: searchQuery });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
