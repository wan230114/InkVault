"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { useEditorStore, type FolderNode } from "@/store/editor-store";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  FolderIcon,
  FolderOpenIcon,
  ChevronRightIcon,
  HomeIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MoveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemId: string | null;
  type: "file" | "folder";
}

function FolderTreePicker({
  folders,
  selectedId,
  onSelect,
  excludeId,
  depth = 0,
}: {
  folders: FolderNode[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  excludeId?: string;
  depth?: number;
}) {
  return (
    <div>
      {/* Root option */}
      <button
        className={cn(
          "flex items-center gap-2 w-full px-2 py-1.5 rounded-sm text-sm hover:bg-accent transition-colors",
          selectedId === null && "bg-accent"
        )}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={() => onSelect(null)}
      >
        <HomeIcon className="h-4 w-4 text-muted-foreground" />
        <span>Root</span>
      </button>
      {folders
        .filter((f) => f.id !== excludeId)
        .map((folder) => (
          <div key={folder.id}>
            <button
              className={cn(
                "flex items-center gap-2 w-full px-2 py-1.5 rounded-sm text-sm hover:bg-accent transition-colors",
                selectedId === folder.id && "bg-accent"
              )}
              style={{ paddingLeft: `${depth * 12 + 8}px` }}
              onClick={() => onSelect(folder.id)}
            >
              <ChevronRightIcon className="h-3 w-3 text-muted-foreground" />
              <FolderIcon className="h-4 w-4 text-amber-500" />
              <span className="truncate">{folder.name}</span>
            </button>
            {folder.children.length > 0 && (
              <FolderTreePicker
                folders={folder.children}
                selectedId={selectedId}
                onSelect={onSelect}
                excludeId={excludeId}
                depth={depth + 1}
              />
            )}
          </div>
        ))}
    </div>
  );
}

export default function MoveDialog({
  open,
  onOpenChange,
  itemId,
  type,
}: MoveDialogProps) {
  const { folders, files, moveFile, moveFolder } = useEditorStore();
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [isMoving, setIsMoving] = useState(false);

  const currentItem =
    type === "file"
      ? files.find((f) => f.id === itemId)
      : null;

  const handleMove = useCallback(async () => {
    if (!itemId) return;
    setIsMoving(true);
    try {
      if (type === "file") {
        await moveFile(itemId, selectedFolderId);
      } else {
        await moveFolder(itemId, selectedFolderId);
      }
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to move:", error);
    } finally {
      setIsMoving(false);
    }
  }, [itemId, type, selectedFolderId, moveFile, moveFolder, onOpenChange]);

  // Reset selection when dialog opens
  useEffect(() => {
    if (open) {
      const nextFolderId = type === "file" ? currentItem?.folderId ?? null : null;
      const frame = requestAnimationFrame(() => setSelectedFolderId(nextFolderId));
      return () => cancelAnimationFrame(frame);
    }
  }, [open, type, currentItem]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Move {type === "file" ? "File" : "Folder"}
          </DialogTitle>
          <DialogDescription>
            {type === "file" && currentItem
              ? `Move "${currentItem.name}" to a new location.`
              : "Select a new parent folder."}
          </DialogDescription>
        </DialogHeader>

        <div className="border rounded-md max-h-64 overflow-y-auto p-2">
          <FolderTreePicker
            folders={folders}
            selectedId={selectedFolderId}
            onSelect={setSelectedFolderId}
            excludeId={type === "folder" ? itemId : undefined}
          />
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isMoving}
          >
            Cancel
          </Button>
          <Button onClick={handleMove} disabled={isMoving}>
            {isMoving ? "Moving..." : "Move Here"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
