"use client";

import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { useEditorStore } from "@/store/editor-store";
import type { FileInfo, FolderNode } from "@/store/editor-store";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  ContextMenuShortcut,
} from "@/components/ui/context-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FolderIcon,
  FolderOpenIcon,
  FileTextIcon,
  ChevronRightIcon,
  CheckIcon,
  DatabaseIcon,
  HardDriveIcon,
  PlusIcon,
  SearchIcon,
  FileIcon,
  StarIcon,
  TagIcon,
  XIcon,
  ImageIcon,
  PackageIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { hashTagColor } from "@/components/editor/file-tags-dialog";

interface FolderItemProps {
  folder: FolderNode;
  depth: number;
  onNewFile: (folderId: string | null, name?: string) => void;
  onNewFolder: (folderId: string | null, name?: string) => void;
  onRename: (id: string, name: string, type: "file" | "folder") => void;
  onDelete: (id: string, type: "file" | "folder") => void;
  onMove: (id: string, type: "file" | "folder") => void;
  onManageTags?: (id: string) => void;
}

const fileTreeNameCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});

function sortByName<T extends { name: string }>(items: readonly T[]) {
  return [...items].sort((a, b) => fileTreeNameCollator.compare(a.name, b.name));
}

function sortFoldersByName(folders: readonly FolderNode[]): FolderNode[] {
  return sortByName(folders).map((folder) => ({
    ...folder,
    children: sortFoldersByName(folder.children),
  }));
}

function sortFilesByName(files: readonly FileInfo[]) {
  return sortByName(files);
}

function FolderItem({
  folder,
  depth,
  onNewFile,
  onNewFolder,
  onRename,
  onDelete,
  onMove,
  onManageTags,
}: FolderItemProps) {
  const {
    selectedFileId,
    expandedFolders,
    toggleFolder,
    selectFile,
    files,
  } = useEditorStore();

  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(folder.name);
  const renameRef = useRef<HTMLInputElement>(null);

  const isExpanded = expandedFolders.has(folder.id);
  const folderFiles = useMemo(
    () => sortFilesByName(files.filter((f) => f.folderId === folder.id)),
    [files, folder.id]
  );
  const showFolderContents = isExpanded;

  useEffect(() => {
    if (isRenaming && renameRef.current) {
      renameRef.current.focus();
      renameRef.current.select();
    }
  }, [isRenaming]);

  const handleRenameSubmit = useCallback(() => {
    if (renameValue.trim() && renameValue !== folder.name) {
      onRename(folder.id, renameValue.trim(), "folder");
    }
    setIsRenaming(false);
  }, [renameValue, folder.name, folder.id, onRename]);

  return (
    <div>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            className={cn(
              "flex items-center gap-1 px-3 py-1.5 my-px cursor-pointer rounded-sm hover:bg-accent/50 hover:scale-[1.01] text-sm group transition-all duration-150",
              depth > 0 && "pl-" + Math.min(depth * 4, 16)
            )}
            style={{ paddingLeft: `${depth * 12 + 8}px` }}
            onClick={() => toggleFolder(folder.id)}
          >
            <button
              className="h-4 w-4 shrink-0 rounded-sm flex items-center justify-center text-muted-foreground hover:bg-accent"
              onClick={(e) => {
                e.stopPropagation();
                toggleFolder(folder.id);
              }}
              title={isExpanded ? "Collapse folder" : "Expand folder"}
            >
              <ChevronRightIcon
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-200",
                  isExpanded && "rotate-90"
                )}
              />
            </button>
            {isExpanded ? (
              <FolderOpenIcon className="h-4 w-4 shrink-0 text-amber-500" />
            ) : (
              <FolderIcon className="h-4 w-4 shrink-0 text-amber-500/70" />
            )}
            {isRenaming ? (
              <Input
                ref={renameRef}
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onBlur={handleRenameSubmit}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleRenameSubmit();
                  if (e.key === "Escape") {
                    setRenameValue(folder.name);
                    setIsRenaming(false);
                  }
                }}
                onClick={(e) => e.stopPropagation()}
                className="h-6 text-sm px-1 py-0 border-primary"
              />
            ) : (
              <span className="truncate flex-1">{folder.name}</span>
            )}
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem onClick={() => onNewFile(folder.id)}>
            <PlusIcon className="mr-2 h-4 w-4" />
            New File
            <ContextMenuShortcut>Ctrl+N</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem onClick={() => onNewFolder(folder.id)}>
            <FolderIcon className="mr-2 h-4 w-4" />
            New Folder
            <ContextMenuShortcut>Ctrl+Shift+N</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem onClick={() => { setRenameValue(folder.name); setIsRenaming(true); }}>
            Rename
          </ContextMenuItem>
          <ContextMenuItem onClick={() => onMove(folder.id, "folder")}>
            Move
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem
            variant="destructive"
            onClick={() => onDelete(folder.id, "folder")}
          >
            Delete
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      {showFolderContents && (
        <div>
          {folder.children.map((child) => (
            <FolderItem
              key={child.id}
              folder={child}
              depth={depth + 1}
              onNewFile={onNewFile}
              onNewFolder={onNewFolder}
              onRename={onRename}
              onDelete={onDelete}
              onMove={onMove}
              onManageTags={onManageTags}
            />
          ))}
          {folderFiles.map((file) => (
            <FileItem
              key={file.id}
              file={file}
              depth={depth + 1}
              onRename={onRename}
              onDelete={onDelete}
              onMove={onMove}
              onManageTags={onManageTags}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FileItem({
  file,
  depth,
  onRename,
  onDelete,
  onMove,
  onManageTags,
}: {
  file: FileInfo;
  depth: number;
  onRename: (id: string, name: string, type: "file" | "folder") => void;
  onDelete: (id: string, type: "file" | "folder") => void;
  onMove: (id: string, type: "file" | "folder") => void;
  onManageTags?: (id: string) => void;
}) {
  const { selectedFileId, selectFile, starredFiles, toggleStar, fileTags } = useEditorStore();
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(file.name);
  const renameRef = useRef<HTMLInputElement>(null);

  const isSelected = selectedFileId === file.id;
  const isStarred = starredFiles.has(file.id);
  const currentFileTags = fileTags[file.id] || [];

  useEffect(() => {
    if (isRenaming && renameRef.current) {
      renameRef.current.focus();
      renameRef.current.select();
    }
  }, [isRenaming]);

  const handleRenameSubmit = useCallback(() => {
    if (renameValue.trim() && renameValue !== file.name) {
      onRename(file.id, renameValue.trim(), "file");
    }
    setIsRenaming(false);
  }, [renameValue, file.name, file.id, onRename]);

  // Get icon based on extension
  const getIcon = () => {
    if (file.name.endsWith(".md")) return <FileTextIcon className={cn("h-4 w-4 shrink-0", isSelected ? "text-emerald-500 dark:text-emerald-400" : "text-emerald-500/80 dark:text-foreground/50")} />;
    return <FileIcon className="h-4 w-4 shrink-0 text-muted-foreground dark:text-foreground/50" />;
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          className={cn(
            "flex items-center gap-1 px-3 py-1.5 my-px cursor-pointer rounded-sm text-sm group transition-all duration-150",
            isSelected
              ? "bg-emerald-500/10 text-foreground border-l-[3px] border-emerald-500 shadow-[inset_0_0_0_1px_theme(colors.emerald.500/15)] transition-all duration-150"
              : "hover:bg-accent/50 hover:scale-[1.005] border-l-[3px] border-transparent hover:border-emerald-500/20 transition-all duration-150"
          )}
          style={{ paddingLeft: `${depth * 12 + 20}px` }}
          onClick={() => selectFile(file.id)}
        >
          {getIcon()}
          {isRenaming ? (
            <Input
              ref={renameRef}
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onBlur={handleRenameSubmit}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleRenameSubmit();
                if (e.key === "Escape") {
                  setRenameValue(file.name);
                  setIsRenaming(false);
                }
              }}
              onClick={(e) => e.stopPropagation()}
              className="h-6 text-sm px-1 py-0 border-primary"
            />
          ) : (
            <span className="truncate flex-1">{file.name}</span>
          )}
          {/* Tag dots */}
          {currentFileTags.length > 0 && (
            <div className="flex items-center gap-0.5 shrink-0">
              {currentFileTags.slice(0, 3).map((tag) => {
                const color = hashTagColor(tag);
                return <span key={tag} className={cn("h-2 w-2 rounded-full", color.dot)} title={tag} />;
              })}
              {currentFileTags.length > 3 && (
                <span className="text-[8px] text-muted-foreground">+{currentFileTags.length - 3}</span>
              )}
            </div>
          )}
          {/* Star toggle */}
          <button
            className={cn(
              "shrink-0 ml-auto p-0.5 rounded transition-all duration-150",
              isStarred
                ? "opacity-100 text-amber-400"
                : "opacity-0 group-hover:opacity-70 hover:!opacity-100 text-muted-foreground hover:text-amber-400"
            )}
            onClick={(e) => {
              e.stopPropagation();
              toggleStar(file.id);
            }}
            title={isStarred ? "Remove from favorites" : "Add to favorites"}
          >
            <StarIcon
              className={cn("h-3.5 w-3.5", isStarred && "fill-current")}
            />
          </button>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onClick={() => toggleStar(file.id)}>
          <StarIcon className={cn("mr-2 h-4 w-4", isStarred && "fill-current text-amber-400")} />
          {isStarred ? "Unstar File" : "Star File"}
        </ContextMenuItem>
        <ContextMenuItem onClick={() => { setRenameValue(file.name); setIsRenaming(true); }}>
          Rename
        </ContextMenuItem>
        <ContextMenuItem onClick={() => onMove(file.id, "file")}>
          Move
        </ContextMenuItem>
        {onManageTags && (
          <ContextMenuItem onClick={() => onManageTags(file.id)}>
            <TagIcon className="mr-2 h-4 w-4" />
            Manage Tags
          </ContextMenuItem>
        )}
        <ContextMenuSeparator />
        <ContextMenuItem
          variant="destructive"
          onClick={() => onDelete(file.id, "file")}
        >
          Delete
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

// Types for asset tree
interface AssetItem {
  type: "folder" | "file";
  path: string;
  name: string;
  size?: number;
  children?: AssetItem[];
}

function AssetTreeItem({
  item,
  depth,
  expandedAssets,
  toggleAssetFolder,
}: {
  item: AssetItem;
  depth: number;
  expandedAssets: Set<string>;
  toggleAssetFolder: (path: string) => void;
}) {
  const isExpanded = expandedAssets.has(item.path);
  const isImage = item.type === "file" && /\.(png|jpe?g|gif|svg|webp|bmp|ico)$/i.test(item.name);

  return (
    <div>
      <div
        className="flex items-center gap-1 px-3 py-1 my-px cursor-pointer rounded-sm text-sm group transition-all duration-150 hover:bg-accent/50"
        style={{ paddingLeft: `${depth * 12 + 20}px` }}
        onClick={() => {
          if (item.type === "folder") toggleAssetFolder(item.path);
          else {
            window.open(`/${item.path}`, "_blank");
          }
        }}
      >
        {item.type === "folder" ? (
          <>
            <ChevronRightIcon
              className={cn(
                "h-3 w-3 shrink-0 text-muted-foreground transition-transform duration-200",
                isExpanded && "rotate-90"
              )}
            />
            {isExpanded ? (
              <FolderOpenIcon className="h-4 w-4 shrink-0 text-purple-400" />
            ) : (
              <FolderIcon className="h-4 w-4 shrink-0 text-purple-400/70" />
            )}
          </>
        ) : (
          <>
            <span className="w-3 shrink-0" />
            {isImage ? (
              <ImageIcon className="h-4 w-4 shrink-0 text-pink-400/80" />
            ) : (
              <FileIcon className="h-4 w-4 shrink-0 text-muted-foreground/60" />
            )}
          </>
        )}
        <span className={cn("truncate flex-1", item.type === "file" && "text-muted-foreground")}>
          {item.name}
        </span>
        {item.type === "file" && item.size !== undefined && (
          <span className="text-[10px] text-muted-foreground/50 shrink-0 ml-1">
            {item.size < 1024
              ? `${item.size}B`
              : item.size < 1048576
                ? `${(item.size / 1024).toFixed(1)}KB`
                : `${(item.size / 1048576).toFixed(1)}MB`}
          </span>
        )}
      </div>
      {isExpanded && item.children && item.children.length > 0 && (
        <div>
          {item.children.map((child) => (
            <AssetTreeItem
              key={child.path}
              item={child}
              depth={depth + 1}
              expandedAssets={expandedAssets}
              toggleAssetFolder={toggleAssetFolder}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function getVaultDisplayName(vaultPath: string | null) {
  if (!vaultPath) return "Internal Library";
  return vaultPath.split(/[\\/]/).filter(Boolean).at(-1) || vaultPath;
}

export default function FileTree({
  onNewFile,
  onNewFolder,
  onRename,
  onDelete,
  onMove,
  onManageTags,
}: {
  onNewFile: (folderId: string | null, name?: string) => void;
  onNewFolder: (folderId: string | null, name?: string) => void;
  onRename: (id: string, name: string, type: "file" | "folder") => void;
  onDelete: (id: string, type: "file" | "folder") => void;
  onMove: (id: string, type: "file" | "folder") => void;
  onManageTags?: (id: string) => void;
}) {
  const {
    folders,
    files,
    fetchTree,
    fetchVaults,
    starredFiles,
    fileTags,
    vaultPath,
    recentVaultPaths,
    openVault,
  } = useEditorStore();
  const [search, setSearch] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [createType, setCreateType] = useState<"file" | "folder">("file");
  const [createValue, setCreateValue] = useState("");
  const createRef = useRef<HTMLInputElement>(null);
  const [activeTagFilter, setActiveTagFilter] = useState<string | null>(null);
  const [vaultDialogOpen, setVaultDialogOpen] = useState(false);
  const [vaultPathInput, setVaultPathInput] = useState("");
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [vaultOpening, setVaultOpening] = useState(false);

  // Asset tree state
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [assetsExpanded, setAssetsExpanded] = useState(false);
  const [expandedAssetPaths, setExpandedAssetPaths] = useState<Set<string>>(new Set());
  const [assetsLoading, setAssetsLoading] = useState(false);

  // Get all unique tags
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    Object.values(fileTags).forEach((tags) => {
      tags.forEach((t) => tagSet.add(t));
    });
    return Array.from(tagSet).sort();
  }, [fileTags]);

  // Filter files by active tag
  const tagFilteredFileIds = useMemo(() => {
    if (!activeTagFilter) return null;
    const ids = new Set<string>();
    Object.entries(fileTags).forEach(([fileId, tags]) => {
      if (tags.includes(activeTagFilter)) ids.add(fileId);
    });
    return ids;
  }, [fileTags, activeTagFilter]);

  useEffect(() => {
    fetchTree();
  }, [fetchTree]);

  useEffect(() => {
    fetchVaults();
  }, [fetchVaults]);

  // Fetch assets tree
  const fetchAssets = useCallback(async () => {
    setAssetsLoading(true);
    try {
      const res = await fetch("/api/assets");
      const data = await res.json();
      if (res.ok) {
        setAssets(data.assets || []);
      }
    } catch {
      // Silently fail - assets are optional
    } finally {
      setAssetsLoading(false);
    }
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      void fetchAssets();
    });
    return () => cancelAnimationFrame(frame);
  }, [fetchAssets]);

  // Re-fetch assets when files change (uploads/deletes)
  useEffect(() => {
    if (files.length > 0) {
      const frame = requestAnimationFrame(() => {
        void fetchAssets();
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [files.length, fetchAssets]);

  const toggleAssetFolder = useCallback((assetPath: string) => {
    setExpandedAssetPaths((prev) => {
      const next = new Set(prev);
      if (next.has(assetPath)) {
        next.delete(assetPath);
      } else {
        next.add(assetPath);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (isCreating && createRef.current) {
      createRef.current.focus();
    }
  }, [isCreating]);

  const rootFolders = useMemo(() => sortFoldersByName(folders), [folders]);
  const rootFiles = useMemo(
    () => sortFilesByName(files.filter((f) => !f.folderId)),
    [files]
  );
  const vaultName = getVaultDisplayName(vaultPath);
  const uniqueRecentVaultPaths = useMemo(
    () => Array.from(new Set(recentVaultPaths)).filter(Boolean),
    [recentVaultPaths]
  );

  // Starred files sorted alphabetically
  const starredFilesList = useMemo(() => {
    return [...starredFiles]
      .map((id) => files.find((f) => f.id === id))
      .filter(Boolean)
      .sort((a, b) => (a!.name.localeCompare(b!.name)));
  }, [starredFiles, files]);
  const showFavorites = starredFilesList.length > 0 && !search;

  // Simple filter (also applies tag filter)
  const filterItems = (items: typeof folders | typeof files) => {
    let filtered = items;
    if (search.trim()) {
      const lower = search.toLowerCase();
      filtered = (items as any[]).filter((item: any) =>
        item.name.toLowerCase().includes(lower)
      );
    }
    // Apply tag filter for files only
    if (tagFilteredFileIds) {
      filtered = (filtered as any[]).filter((item: any) =>
        !item.folderId && !item.children ? tagFilteredFileIds.has(item.id) : true
      );
    }
    return filtered;
  };

  const handleCreateSubmit = useCallback(() => {
    if (createValue.trim()) {
      if (createType === "file") {
        onNewFile(null, createValue.trim());
      } else {
        onNewFolder(null, createValue.trim());
      }
    }
    setIsCreating(false);
    setCreateValue("");
  }, [createValue, createType, onNewFile, onNewFolder]);

  const startCreate = (type: "file" | "folder") => {
    setCreateType(type);
    setIsCreating(true);
    setCreateValue("");
  };

  const openVaultDialog = () => {
    setVaultPathInput(vaultPath || "");
    setVaultError(null);
    setVaultDialogOpen(true);
  };

  const handleOpenVault = async (path: string | null) => {
    setVaultOpening(true);
    setVaultError(null);
    try {
      await openVault(path);
      setVaultDialogOpen(false);
    } catch (error) {
      setVaultError(error instanceof Error ? error.message : "Failed to open vault");
    } finally {
      setVaultOpening(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b flex items-center justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60" style={{ letterSpacing: "0.08em" }}>
          Explorer
        </h2>
        <div className="flex gap-0.5">
          <button
            onClick={() => startCreate("file")}
            className="p-1 rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors duration-150"
            title="New File (Ctrl+N)"
          >
            <PlusIcon className="h-4 w-4" />
          </button>
          <button
            onClick={() => startCreate("folder")}
            className="p-1 rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors duration-150"
            title="New Folder (Ctrl+Shift+N)"
          >
            <FolderIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="px-3 py-2">
        <div className="relative">
          <SearchIcon className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search files..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-7 h-8 text-sm"
          />
        </div>
      </div>

      {/* Create input */}
      {isCreating && (
        <div className="px-3 pb-2">
          <Input
            ref={createRef}
            placeholder={createType === "file" ? "New file name..." : "New folder name..."}
            value={createValue}
            onChange={(e) => setCreateValue(e.target.value)}
            onBlur={handleCreateSubmit}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                if (createValue.trim()) {
                  if (createType === "file") onNewFile(null, createValue.trim());
                  else onNewFolder(null, createValue.trim());
                }
                setIsCreating(false);
                setCreateValue("");
              }
              if (e.key === "Escape") {
                setIsCreating(false);
                setCreateValue("");
              }
            }}
            className="h-7 text-sm"
          />
        </div>
      )}

      {/* Tag filter bar */}
      {allTags.length > 0 && !search && (
        <div className="px-3 pb-2">
          <div className="flex items-center gap-0.5 mb-1.5">
            <TagIcon className="h-3 w-3 text-muted-foreground/60 shrink-0" />
            <span className="text-[10px] text-muted-foreground/60 uppercase tracking-wider font-medium">Tags</span>
          </div>
          <div className="flex flex-wrap gap-1">
            <button
              className={cn(
                "px-2 py-0.5 rounded-full text-[10px] font-medium border transition-all duration-150",
                !activeTagFilter
                  ? "bg-primary/10 text-primary border-primary/30"
                  : "bg-muted/50 text-muted-foreground border-transparent hover:border-border/50 hover:bg-muted"
              )}
              onClick={() => setActiveTagFilter(null)}
            >
              All
            </button>
            {allTags.map((tag) => {
              const color = hashTagColor(tag);
              const isActive = activeTagFilter === tag;
              const count = Object.values(fileTags).filter((t) => t.includes(tag)).length;
              return (
                <button
                  key={tag}
                  className={cn(
                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border transition-all duration-150",
                    isActive
                      ? cn(color.bg, color.text, color.border, "shadow-sm")
                      : cn(color.bg, color.text, "border-transparent opacity-70 hover:opacity-100 hover:shadow-sm")
                  )}
                  onClick={() => setActiveTagFilter(isActive ? null : tag)}
                >
                  <span className={cn("h-1.5 w-1.5 rounded-full", color.dot)} />
                  {tag}
                  <span className="opacity-50">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Tag filter active indicator */}
      {activeTagFilter && (
        <div className="mx-3 mb-1 flex items-center gap-1.5 px-2 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-md">
          <TagIcon className="h-3 w-3 text-emerald-500" />
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Filtered by: {activeTagFilter}</span>
          <button
            className="ml-auto text-emerald-500 hover:text-emerald-600 transition-colors"
            onClick={() => setActiveTagFilter(null)}
          >
            <XIcon className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Tree */}
      <div className="flex-1 overflow-y-auto px-1 pb-2">
        {/* Favorites section */}
        {showFavorites && (
          <div className="mb-1">
            <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider">
              <StarIcon className="h-3.5 w-3.5 text-amber-400 fill-current" />
              <span>Favorites</span>
            </div>
            {starredFilesList.map((file) => (
              file && (
                <FileItem
                  key={`star-${file.id}`}
                  file={file}
                  depth={0}
                  onRename={onRename}
                  onDelete={onDelete}
                  onMove={onMove}
                  onManageTags={onManageTags}
                />
              )
            ))}
            <div className="my-1 mx-2 border-t border-border/50" />
          </div>
        )}

        {rootFolders.length === 0 && rootFiles.length === 0 && !search && !showFavorites && (
          <div className="text-center py-8 text-muted-foreground text-sm">
            <FileTextIcon className="h-8 w-8 mx-auto mb-2 opacity-40 animate-float" />
            <p>No files yet</p>
            <p className="text-xs mt-1">
              Create a file to get started
            </p>
          </div>
        )}
        {filterItems(rootFolders).map((folder) => (
          <FolderItem
            key={folder.id}
            folder={folder}
            depth={0}
            onNewFile={onNewFile}
            onNewFolder={onNewFolder}
            onRename={onRename}
            onDelete={onDelete}
            onMove={onMove}
            onManageTags={onManageTags}
          />
        ))}
        {filterItems(rootFiles).map((file) => (
          <FileItem
            key={file.id}
            file={file}
            depth={0}
            onRename={onRename}
            onDelete={onDelete}
            onMove={onMove}
            onManageTags={onManageTags}
          />
        ))}
        {search && filterItems(rootFolders).length === 0 && filterItems(rootFiles).length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            No results found
          </p>
        )}

        {/* Assets section */}
        {!search && assets.length > 0 && (
          <div className="mt-2">
            <div className="mx-2 border-t border-border/50" />
            <button
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider w-full hover:bg-accent/30 rounded-sm transition-colors duration-150"
              onClick={() => setAssetsExpanded(!assetsExpanded)}
            >
              <PackageIcon className="h-3.5 w-3.5 text-purple-400" />
              <span className="flex-1 text-left">Assets</span>
              <ChevronRightIcon
                className={cn(
                  "h-3 w-3 text-muted-foreground transition-transform duration-200",
                  assetsExpanded && "rotate-90"
                )}
              />
            </button>
            {assetsExpanded && (
              <div>
                {assets.map((assetGroup) => (
                  <div key={assetGroup.path}>
                    <div
                      className="flex items-center gap-1 px-3 py-1 my-px cursor-pointer rounded-sm text-sm group transition-all duration-150 hover:bg-accent/50"
                      style={{ paddingLeft: "8px" }}
                      onClick={() => toggleAssetFolder(assetGroup.path)}
                    >
                      <ChevronRightIcon
                        className={cn(
                          "h-3 w-3 shrink-0 text-muted-foreground transition-transform duration-200",
                          expandedAssetPaths.has(assetGroup.path) && "rotate-90"
                        )}
                      />
                      <FolderOpenIcon className="h-4 w-4 shrink-0 text-purple-400" />
                      <span className="truncate flex-1 font-medium">{assetGroup.name}</span>
                    </div>
                    {expandedAssetPaths.has(assetGroup.path) && assetGroup.children && (
                      <div>
                        {assetGroup.children.map((child) => (
                          <AssetTreeItem
                            key={child.path}
                            item={child}
                            depth={0}
                            expandedAssets={expandedAssetPaths}
                            toggleAssetFolder={toggleAssetFolder}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Vault switcher */}
      <div className="border-t border-border/60 p-2 bg-sidebar/95">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="flex w-full items-center gap-2 rounded-md border border-border/60 bg-background/60 px-2.5 py-2 text-left text-xs transition-colors hover:bg-accent/60"
              title="Switch project"
            >
              {vaultPath ? (
                <HardDriveIcon className="h-4 w-4 shrink-0 text-emerald-500" />
              ) : (
                <DatabaseIcon className="h-4 w-4 shrink-0 text-emerald-500" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-foreground">{vaultName}</span>
                <span className="block truncate text-[10px] text-muted-foreground">
                  {vaultPath || "Internal database library"}
                </span>
              </span>
              <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 -rotate-90 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="top"
            align="start"
            sideOffset={8}
            className="w-[--radix-dropdown-menu-trigger-width] min-w-72 p-1"
          >
            <DropdownMenuLabel className="px-2 py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
              Projects
            </DropdownMenuLabel>
            <DropdownMenuItem
              className="gap-2"
              disabled={vaultOpening}
              onClick={() => void handleOpenVault(null)}
            >
              <DatabaseIcon className="h-4 w-4 shrink-0 text-emerald-500" />
              <span className="min-w-0 flex-1">
                <span className="block truncate">Internal Library</span>
                <span className="block truncate text-[10px] text-muted-foreground">
                  Database library
                </span>
              </span>
              {!vaultPath && <CheckIcon className="h-3.5 w-3.5 shrink-0 text-emerald-500" />}
            </DropdownMenuItem>

            {uniqueRecentVaultPaths.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="px-2 py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                  Recent
                </DropdownMenuLabel>
                {uniqueRecentVaultPaths.map((recentPath) => (
                  <DropdownMenuItem
                    key={recentPath}
                    className="gap-2"
                    disabled={vaultOpening}
                    onClick={() => void handleOpenVault(recentPath)}
                  >
                    <HardDriveIcon className="h-4 w-4 shrink-0 text-emerald-500" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{getVaultDisplayName(recentPath)}</span>
                      <span className="block truncate text-[10px] text-muted-foreground">
                        {recentPath}
                      </span>
                    </span>
                    {vaultPath === recentPath && (
                      <CheckIcon className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    )}
                  </DropdownMenuItem>
                ))}
              </>
            )}

            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="gap-2"
              disabled={vaultOpening}
              onClick={openVaultDialog}
            >
              <PlusIcon className="h-4 w-4 shrink-0 text-emerald-500" />
              Open Other Project...
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={vaultDialogOpen} onOpenChange={setVaultDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Open project folder</DialogTitle>
            <DialogDescription>
              Use an absolute folder path from this computer.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <Input
              value={vaultPathInput}
              onChange={(e) => setVaultPathInput(e.target.value)}
              placeholder="/Users/chenjun/Documents/Notes"
              onKeyDown={(e) => {
                if (e.key === "Enter" && vaultPathInput.trim()) {
                  void handleOpenVault(vaultPathInput.trim());
                }
              }}
            />
            {vaultError && (
              <p className="text-xs text-destructive">{vaultError}</p>
            )}
            <div className="space-y-1.5">
              <Button
                type="button"
                variant={!vaultPath ? "default" : "outline"}
                className="w-full justify-start"
                disabled={vaultOpening}
                onClick={() => void handleOpenVault(null)}
              >
                <DatabaseIcon className="h-4 w-4" />
                Internal Library
              </Button>
              {uniqueRecentVaultPaths.map((recentPath) => (
                <Button
                  key={recentPath}
                  type="button"
                  variant={vaultPath === recentPath ? "default" : "outline"}
                  className="w-full justify-start min-w-0"
                  disabled={vaultOpening}
                  onClick={() => void handleOpenVault(recentPath)}
                >
                  <HardDriveIcon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{recentPath}</span>
                </Button>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setVaultDialogOpen(false)}
              disabled={vaultOpening}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={vaultOpening || !vaultPathInput.trim()}
              onClick={() => void handleOpenVault(vaultPathInput.trim())}
            >
              Open Folder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
