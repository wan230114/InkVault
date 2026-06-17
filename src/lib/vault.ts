import { promises as fs } from "fs";
import path from "path";

export interface VaultSettings {
  activePath: string | null;
  recentPaths: string[];
}

export interface VaultFolderNode {
  id: string;
  name: string;
  parentId: string | null;
  children: VaultFolderNode[];
  createdAt: string;
  updatedAt: string;
}

export interface VaultFileInfo {
  id: string;
  name: string;
  content: string;
  folderId: string | null;
  folder: { id: string; name: string; parentId: string | null } | null;
  attachments: [];
  createdAt: string;
  updatedAt: string;
}

const SETTINGS_PATH = path.join(process.cwd(), "db", "vaults.json");
const IGNORED_DIRS = new Set([
  ".git",
  ".next",
  "node_modules",
  ".obsidian",
  ".trash",
  ".DS_Store",
]);

export function encodeVaultId(type: "file" | "folder", relativePath: string) {
  const encoded = Buffer.from(relativePath, "utf8").toString("base64url");
  return `fs-${type}:${encoded}`;
}

export function decodeVaultId(id: string, expectedType: "file" | "folder") {
  const prefix = `fs-${expectedType}:`;
  if (!id.startsWith(prefix)) return null;
  return Buffer.from(id.slice(prefix.length), "base64url").toString("utf8");
}

export function isVaultId(id: string) {
  return id.startsWith("fs-file:") || id.startsWith("fs-folder:");
}

export async function readVaultSettings(): Promise<VaultSettings> {
  try {
    const raw = await fs.readFile(SETTINGS_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<VaultSettings>;
    return {
      activePath: typeof parsed.activePath === "string" ? parsed.activePath : null,
      recentPaths: Array.isArray(parsed.recentPaths)
        ? parsed.recentPaths.filter((p): p is string => typeof p === "string")
        : [],
    };
  } catch {
    return { activePath: null, recentPaths: [] };
  }
}

export async function writeVaultSettings(settings: VaultSettings) {
  await fs.mkdir(path.dirname(SETTINGS_PATH), { recursive: true });
  await fs.writeFile(SETTINGS_PATH, JSON.stringify(settings, null, 2), "utf8");
}

export async function setActiveVaultPath(vaultPath: string | null) {
  const current = await readVaultSettings();
  if (!vaultPath) {
    const next = { ...current, activePath: null };
    await writeVaultSettings(next);
    return next;
  }

  const resolved = path.resolve(vaultPath);
  const stats = await fs.stat(resolved);
  if (!stats.isDirectory()) {
    throw new Error("Path is not a directory");
  }

  const recentPaths = [resolved, ...current.recentPaths.filter((p) => p !== resolved)].slice(0, 12);
  const next = { activePath: resolved, recentPaths };
  await writeVaultSettings(next);
  return next;
}

export async function getActiveVaultPath() {
  const settings = await readVaultSettings();
  return settings.activePath;
}

export function isPathInsideVault(vaultPath: string, targetPath: string) {
  const relative = path.relative(vaultPath, targetPath);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

export function resolveVaultPath(vaultPath: string, relativePath: string) {
  const targetPath = path.resolve(vaultPath, relativePath);
  if (!isPathInsideVault(vaultPath, targetPath)) {
    throw new Error("Path escapes active vault");
  }
  return targetPath;
}

function toPosixPath(value: string) {
  return value.split(path.sep).join("/");
}

function isMarkdownFile(fileName: string) {
  return /\.(md|markdown)$/i.test(fileName);
}

async function safeStat(filePath: string) {
  try {
    return await fs.stat(filePath);
  } catch {
    return null;
  }
}

export async function buildVaultTree(vaultPath: string) {
  const folders: VaultFolderNode[] = [];
  const files: VaultFileInfo[] = [];

  async function walk(absDir: string, parentId: string | null): Promise<VaultFolderNode[]> {
    const entries = await fs.readdir(absDir, { withFileTypes: true });
    const childFolders: VaultFolderNode[] = [];

    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) continue;
        const absChild = path.join(absDir, entry.name);
        const relative = toPosixPath(path.relative(vaultPath, absChild));
        const stat = await safeStat(absChild);
        const folderId = encodeVaultId("folder", relative);
        const folder: VaultFolderNode = {
          id: folderId,
          name: entry.name,
          parentId,
          children: [],
          createdAt: (stat?.birthtime ?? new Date()).toISOString(),
          updatedAt: (stat?.mtime ?? new Date()).toISOString(),
        };
        folder.children = await walk(absChild, folderId);
        folders.push(folder);
        childFolders.push(folder);
      } else if (entry.isFile() && isMarkdownFile(entry.name)) {
        const absFile = path.join(absDir, entry.name);
        const relative = toPosixPath(path.relative(vaultPath, absFile));
        const stat = await safeStat(absFile);
        files.push({
          id: encodeVaultId("file", relative),
          name: entry.name,
          content: "",
          folderId: parentId,
          folder: parentId
            ? {
                id: parentId,
                name: path.basename(absDir),
                parentId: null,
              }
            : null,
          attachments: [],
          createdAt: (stat?.birthtime ?? new Date()).toISOString(),
          updatedAt: (stat?.mtime ?? new Date()).toISOString(),
        });
      }
    }

    return childFolders;
  }

  const roots = await walk(vaultPath, null);
  return { folders: roots, flatFolders: folders, files };
}

export async function getVaultFile(vaultPath: string, id: string): Promise<VaultFileInfo | null> {
  const relative = decodeVaultId(id, "file");
  if (!relative) return null;
  const absFile = resolveVaultPath(vaultPath, relative);
  const stat = await safeStat(absFile);
  if (!stat?.isFile()) return null;
  const folderRelative = toPosixPath(path.dirname(relative));
  const hasFolder = folderRelative !== ".";
  return {
    id,
    name: path.basename(relative),
    content: await fs.readFile(absFile, "utf8"),
    folderId: hasFolder ? encodeVaultId("folder", folderRelative) : null,
    folder: hasFolder
      ? {
          id: encodeVaultId("folder", folderRelative),
          name: path.basename(folderRelative),
          parentId: null,
        }
      : null,
    attachments: [],
    createdAt: stat.birthtime.toISOString(),
    updatedAt: stat.mtime.toISOString(),
  };
}

export async function createVaultFile(
  vaultPath: string,
  name: string,
  folderId: string | null,
  content = ""
) {
  const folderRelative = folderId ? decodeVaultId(folderId, "folder") : null;
  const targetDir = folderRelative ? resolveVaultPath(vaultPath, folderRelative) : vaultPath;
  const fileName = name.endsWith(".md") || name.endsWith(".markdown") ? name : `${name}.md`;
  const targetPath = resolveVaultPath(vaultPath, path.join(path.relative(vaultPath, targetDir), fileName));
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, content, { flag: "wx" });
  const relative = toPosixPath(path.relative(vaultPath, targetPath));
  return getVaultFile(vaultPath, encodeVaultId("file", relative));
}

export async function createVaultFolder(vaultPath: string, name: string, parentId: string | null) {
  const parentRelative = parentId ? decodeVaultId(parentId, "folder") : null;
  const parentDir = parentRelative ? resolveVaultPath(vaultPath, parentRelative) : vaultPath;
  const targetPath = resolveVaultPath(vaultPath, path.join(path.relative(vaultPath, parentDir), name));
  await fs.mkdir(targetPath, { recursive: false });
  const stat = await fs.stat(targetPath);
  const relative = toPosixPath(path.relative(vaultPath, targetPath));
  return {
    id: encodeVaultId("folder", relative),
    name,
    parentId,
    children: [],
    createdAt: stat.birthtime.toISOString(),
    updatedAt: stat.mtime.toISOString(),
  };
}
