"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useEditorStore, type FolderNode } from "@/store/editor-store";

interface NewItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: "file" | "folder";
  defaultFolderId?: string | null;
}

function getAllFolders(
  folders: FolderNode[],
  parent?: { id: string; name: string; depth: number }
): { id: string; name: string; depth: number }[] {
  const result: { id: string; name: string; depth: number }[] = [];
  for (const folder of folders) {
    result.push({
      id: folder.id,
      name: folder.name,
      depth: parent ? parent.depth + 1 : 0,
    });
    if (folder.children.length > 0) {
      result.push(
        ...getAllFolders(folder.children, {
          id: folder.id,
          name: folder.name,
          depth: parent ? parent.depth + 1 : 0,
        })
      );
    }
  }
  return result;
}

export default function NewItemDialog({
  open,
  onOpenChange,
  type,
  defaultFolderId,
}: NewItemDialogProps) {
  const { folders, createFile, createFolder } = useEditorStore();
  const [name, setName] = useState("");
  const [folderId, setFolderId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const allFolders = getAllFolders(folders);

  useEffect(() => {
    if (open) {
      const frame = requestAnimationFrame(() => {
        setName("");
        setFolderId(defaultFolderId ?? null);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [open, defaultFolderId]);

  useEffect(() => {
    if (open && inputRef.current) {
      const frame = requestAnimationFrame(() => inputRef.current?.focus());
      return () => cancelAnimationFrame(frame);
    }
  }, [open]);

  const handleCreate = useCallback(async () => {
    if (!name.trim()) return;
    setIsCreating(true);
    try {
      if (type === "file") {
        await createFile(name.trim(), folderId);
      } else {
        await createFolder(name.trim(), folderId);
      }
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to create:", error);
    } finally {
      setIsCreating(false);
    }
  }, [name, folderId, type, createFile, createFolder, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            New {type === "file" ? "File" : "Folder"}
          </DialogTitle>
          <DialogDescription>
            Create a new {type === "file" ? "markdown file" : "folder"}.{" "}
            {type === "file" && ".md extension will be added automatically."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="item-name">
              {type === "file" ? "File Name" : "Folder Name"}
            </Label>
            <Input
              ref={inputRef}
              id="item-name"
              placeholder={
                type === "file" ? "my-document" : "My Folder"
              }
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreate();
              }}
            />
          </div>

          <div className="space-y-2">
            <Label>Location</Label>
            <Select
              value={folderId || "__root__"}
              onValueChange={(v) =>
                setFolderId(v === "__root__" ? null : v)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Root" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__root__">Root</SelectItem>
                {allFolders.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {"  ".repeat(f.depth)}{f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isCreating}
          >
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={!name.trim() || isCreating}>
            {isCreating ? "Creating..." : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
