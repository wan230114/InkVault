"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { XIcon, PlusIcon, TrashIcon, TagIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const TAG_COLORS = [
  { name: "emerald", bg: "bg-emerald-100 dark:bg-emerald-900/30", text: "text-emerald-700 dark:text-emerald-300", dot: "bg-emerald-500", border: "border-emerald-200 dark:border-emerald-800" },
  { name: "blue", bg: "bg-blue-100 dark:bg-blue-900/30", text: "text-blue-700 dark:text-blue-300", dot: "bg-blue-500", border: "border-blue-200 dark:border-blue-800" },
  { name: "amber", bg: "bg-amber-100 dark:bg-amber-900/30", text: "text-amber-700 dark:text-amber-300", dot: "bg-amber-500", border: "border-amber-200 dark:border-amber-800" },
  { name: "rose", bg: "bg-rose-100 dark:bg-rose-900/30", text: "text-rose-700 dark:text-rose-300", dot: "bg-rose-500", border: "border-rose-200 dark:border-rose-800" },
  { name: "violet", bg: "bg-violet-100 dark:bg-violet-900/30", text: "text-violet-700 dark:text-violet-300", dot: "bg-violet-500", border: "border-violet-200 dark:border-violet-800" },
  { name: "cyan", bg: "bg-cyan-100 dark:bg-cyan-900/30", text: "text-cyan-700 dark:text-cyan-300", dot: "bg-cyan-500", border: "border-cyan-200 dark:border-cyan-800" },
  { name: "orange", bg: "bg-orange-100 dark:bg-orange-900/30", text: "text-orange-700 dark:text-orange-300", dot: "bg-orange-500", border: "border-orange-200 dark:border-orange-800" },
  { name: "pink", bg: "bg-pink-100 dark:bg-pink-900/30", text: "text-pink-700 dark:text-pink-300", dot: "bg-pink-500", border: "border-pink-200 dark:border-pink-800" },
];

function hashTagColor(tag: string): typeof TAG_COLORS[number] {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = ((hash << 5) - hash + tag.charCodeAt(i)) | 0;
  }
  return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
}

/** Get all unique tags from all files */
function getAllTags(fileTags: Record<string, string[]>): string[] {
  const tagSet = new Set<string>();
  Object.values(fileTags).forEach((tags) => {
    tags.forEach((t) => tagSet.add(t));
  });
  return Array.from(tagSet).sort();
}

/** Get count of files with a given tag */
function getTagFileCount(fileTags: Record<string, string[]>, tag: string): number {
  return Object.values(fileTags).filter((tags) => tags.includes(tag)).length;
}

interface FileTagsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fileId: string | null;
  fileName: string;
}

export { hashTagColor, TAG_COLORS, getAllTags, getTagFileCount };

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
  const allTags = useMemo(() => getAllTags(fileTags), [fileTags]);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  // Reset new tag when dialog closes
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
      toast.error("Tag already exists on this file");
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

  const handleQuickAdd = useCallback(
    (tag: string) => {
      if (!fileId || tags.includes(tag) || tags.length >= 5) return;
      addFileTag(fileId, tag);
    },
    [fileId, tags, addFileTag]
  );

  const availableTags = allTags.filter((t) => !tags.includes(t));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-md bg-emerald-500/15 flex items-center justify-center">
              <TagIcon className="h-3.5 w-3.5 text-emerald-500" />
            </div>
            Manage Tags
          </DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground/70">{fileName}</span>
            <span className="text-muted-foreground"> — add up to 5 tags to organize your files</span>
          </DialogDescription>
        </DialogHeader>
        <div className="mt-3 space-y-4">
          {/* Current file tags */}
          <div>
            <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-2">
              File Tags ({tags.length}/5)
            </div>
            {tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => {
                  const color = hashTagColor(tag);
                  return (
                    <span
                      key={tag}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all duration-150 shadow-sm",
                        color.bg,
                        color.text,
                        color.border
                      )}
                    >
                      <span className={cn("h-2 w-2 rounded-full", color.dot)} />
                      {tag}
                      <button
                        className="ml-0.5 hover:opacity-60 transition-opacity rounded-full hover:bg-black/5 dark:hover:bg-white/10 p-0.5"
                        onClick={() => handleRemoveTag(tag)}
                        aria-label={`Remove tag ${tag}`}
                      >
                        <XIcon className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground/60 italic">
                No tags yet. Add tags below.
              </p>
            )}
          </div>

          {/* Add new tag input */}
          <div className="flex items-center gap-2">
            <Input
              ref={inputRef}
              placeholder={tags.length >= 5 ? "Max 5 tags reached" : "Add new tag..."}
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
              className="h-8 px-3 shrink-0"
            >
              <PlusIcon className="h-3.5 w-3.5" />
            </Button>
          </div>

          {/* Quick-add existing tags */}
          {availableTags.length > 0 && (
            <div>
              <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-2">
                Existing Tags
              </div>
              <div className="flex flex-wrap gap-1.5">
                {availableTags.map((tag) => {
                  const color = hashTagColor(tag);
                  const count = getTagFileCount(fileTags, tag);
                  return (
                    <button
                      key={tag}
                      className={cn(
                        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border transition-all duration-150",
                        color.bg,
                        color.text,
                        color.border,
                        "hover:shadow-sm hover:scale-105 active:scale-95"
                      )}
                      onClick={() => handleQuickAdd(tag)}
                      disabled={tags.length >= 5}
                    >
                      <span className={cn("h-1.5 w-1.5 rounded-full", color.dot)} />
                      {tag}
                      <span className="text-[9px] opacity-60">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tags.length >= 5 && (
            <p className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
              Maximum 5 tags per file
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
