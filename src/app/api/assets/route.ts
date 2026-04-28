import { NextResponse } from "next/server";
import { readdirSync, statSync } from "fs";
import path from "path";

interface AssetItem {
  type: "folder" | "file";
  path: string;
  name: string;
  size?: number;
  children?: AssetItem[];
}

function scanDirectory(dirPath: string, relativePath: string): AssetItem[] {
  const items: AssetItem[] = [];
  const absoluteDir = path.join(process.cwd(), "public", dirPath);

  try {
    const entries = readdirSync(absoluteDir, { withFileTypes: true });

    // Sort: folders first, then files alphabetically
    const sorted = entries.sort((a, b) => {
      if (a.isDirectory() && !b.isDirectory()) return -1;
      if (!a.isDirectory() && b.isDirectory()) return 1;
      return a.name.localeCompare(b.name);
    });

    for (const entry of sorted) {
      const entryRelPath = relativePath ? `${relativePath}/${entry.name}` : entry.name;
      const fullRelPath = dirPath ? `${dirPath}/${entry.name}` : entry.name;

      if (entry.isDirectory()) {
        const children = scanDirectory(fullRelPath, entryRelPath);
        items.push({
          type: "folder",
          path: fullRelPath,
          name: entry.name,
          children,
        });
      } else {
        try {
          const stat = statSync(path.join(absoluteDir, entry.name));
          items.push({
            type: "file",
            path: fullRelPath,
            name: entry.name,
            size: stat.size,
          });
        } catch {
          // Skip files we can't stat
        }
      }
    }
  } catch {
    // Directory doesn't exist or can't be read
  }

  return items;
}

export async function GET() {
  try {
    const uploadsDir = path.join(process.cwd(), "public", "uploads");

    // Check if uploads directory exists
    let topLevelFolders: string[] = [];
    try {
      const entries = readdirSync(uploadsDir, { withFileTypes: true });
      topLevelFolders = entries
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
        .sort();
    } catch {
      // uploads directory doesn't exist yet
      return NextResponse.json({ assets: [] });
    }

    // Scan each top-level folder for assets
    const assets: AssetItem[] = [];

    for (const folderName of topLevelFolders) {
      const folderAssetsDir = path.join("uploads", folderName, "assets");
      const absoluteAssetsDir = path.join(process.cwd(), "public", folderAssetsDir);

      try {
        // Check if assets directory exists within this folder
        statSync(absoluteAssetsDir);

        // Scan the assets directory
        const children = scanDirectory(folderAssetsDir, `${folderName}/assets`);
        if (children.length > 0) {
          assets.push({
            type: "folder",
            path: folderAssetsDir,
            name: folderName,
            children,
          });
        }
      } catch {
        // No assets directory in this folder, skip
      }
    }

    // Also check for assets in root (files not in any folder)
    const rootAssetsDir = path.join("uploads", "assets");
    const absoluteRootAssetsDir = path.join(process.cwd(), "public", rootAssetsDir);
    try {
      statSync(absoluteRootAssetsDir);
      const children = scanDirectory(rootAssetsDir, "assets");
      if (children.length > 0) {
        assets.unshift({
          type: "folder",
          path: rootAssetsDir,
          name: "(Root)",
          children,
        });
      }
    } catch {
      // No root assets
    }

    return NextResponse.json({ assets });
  } catch (error) {
    console.error("Error scanning assets:", error);
    return NextResponse.json({ assets: [] });
  }
}
