"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useEditorStore } from "@/store/editor-store";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { XIcon, PlusIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const TAG_COLORS = [
  { name: "red", bg: "bg-red-100 dark:bg-red-900/30", text: "text-red-700 dark:text-red-300", dot: "bg-red-500" },
  { name: "orange", bg: "bg-orange-100 dark:bg-orange-900/30", text: "text-orange-700 dark:text-orange-300", dot: "bg-orange-500" },
  { name: "amber", bg: "bg-amber-100 dark:bg-amber-900/30", text: "text-amber-700 dark:text-amber-300", dot: "bg-amber-500" },
  { name: "green", bg: "bg-green-100 dark:bg-green-900/30", text: "text-green-700 dark:text-green-300", dot: "bg-green-500" },
  { name: "teal", bg: "bg-teal-100 dark:bg-teal-900/30", text: "text-teal-700 dark:text-teal-300", dot: "bg-teal-500" },
  { name: "cyan", bg: "bg-cyan-100 dark:bg-cyan-900/30", text: "text-cyan-700 dark:text-cyan-300", dot: "bg-cyan-500" },
  { name: "sky", bg: "bg-sky-100 dark:bg-sky-900/30", text: "text-sky-700 dark:text-sky-300", dot: "bg-sky-500" },
  { name: "purple", bg: "bg-purple-100 dark:bg-purple-900/30", text: "text-purple-700 dark:text-purple-300", dot: "bg-purple-500" },
];

function hashTagColor(tag: string): typeof TAG_COLORS[number] {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = ((hash << 5) - hash + tag.charCodeAt(i)) | 0;
  }
  return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
}

interface FileTagsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fileId: string | null;
  fileName: string;
}

export { hashTagColor, TAG_COLORS };

export default function FileTagsDialog({
  open,
  onOpenChange,
  fileId,
  fileName,
}: FileTagsDialogProps) {
  const fileTags = useEditorStore((s) => s.fileTags);
  const addFileTag = useEditorStore((s) => s.addFileTag);
  const removeFileTag = useEditorStore((s) => s.removeFileTag);
  const [newTag, setNewTag] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const tags = fileId ? fileTags[fileId] || [] : [];

  const prevOpenRef = useRef(open);
  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
    prevOpenRef.current = open;
  }, [open]);

  // Reset new tag when dialog closes (using cleanup in effect)
  const [prevIsOpen, setPrevIsOpen] = useState(open);
  if (open !== prevIsOpen) {
    if (!open) {
      setNewTag("");
    }
    setPrevIsOpen(open);
  }

  const handleAddTag = useCallback(() => {
    const tag = newTag.trim().toLowerCase();
    if (!tag) return;
    if (tag.length > 20) {
      toast.error("Tag must be 20 characters or less");
      return;
    }
    if (tags.length >= 5) {
      toast.error("Maximum 5 tags per file");
      return;
    }
    if (tags.includes(tag)) {
      toast.error("Tag already exists");
      return;
    }
    if (!fileId) return;
    addFileTag(fileId, tag);
    setNewTag("");
  }, [newTag, tags, fileId, addFileTag]);

  const handleRemoveTag = useCallback(
    (tag: string) => {
      if (!fileId) return;
      removeFileTag(fileId, tag);
    },
    [fileId, removeFileTag]
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="text-base">🏷️</span>
            Manage Tags
          </DialogTitle>
          <DialogDescription>
            {fileName}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-3">
          {/* Existing tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {tags.map((tag) => {
                const color = hashTagColor(tag);
                return (
                  <span
                    key={tag}
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium",
                      color.bg,
                      color.text
                    )}
                  >
                    <span className={cn("h-1.5 w-1.5 rounded-full", color.dot)} />
                    {tag}
                    <button
                      className="ml-0.5 hover:opacity-70 transition-opacity"
                      onClick={() => handleRemoveTag(tag)}
                      aria-label={`Remove tag ${tag}`}
                    >
                      <XIcon className="h-3 w-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          {/* Add new tag input */}
          <div className="flex items-center gap-2">
            <Input
              ref={inputRef}
              placeholder={tags.length >= 5 ? "Max 5 tags" : "Add tag..."}
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
              maxLength={20}
              disabled={tags.length >= 5}
              className="h-8 text-sm"
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={handleAddTag}
              disabled={!newTag.trim() || tags.length >= 5}
              className="h-8 px-3"
            >
              <PlusIcon className="h-3.5 w-3.5" />
            </Button>
          </div>
          {tags.length >= 5 && (
            <p className="text-[10px] text-muted-foreground mt-1">
              Maximum 5 tags per file
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
