"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";
import { toast } from "sonner";
import {
  HistoryIcon,
  RotateCcwIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  FileTextIcon,
  ClockIcon,
  TypeIcon,
  HashIcon,
  ArrowLeftRightIcon,
} from "lucide-react";

interface Revision {
  id: string;
  content: string;
  createdAt: string;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function getWordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function DiffView({ oldContent, newContent }: { oldContent: string; newContent: string }) {
  const oldLines = oldContent.split("\n");
  const newLines = newContent.split("\n");
  const maxLen = Math.max(oldLines.length, newLines.length);

  return (
    <div className="font-mono text-xs overflow-auto max-h-64">
      {Array.from({ length: maxLen }).map((_, i) => {
        const oldLine = oldLines[i];
        const newLine = newLines[i];
        const removed = i >= newLines.length;
        const added = i >= oldLines.length;
        const changed = oldLine !== newLine;

        return (
          <div
            key={i}
            className={cn(
              "flex",
              changed && !removed && !added && "bg-amber-500/10",
              added && "bg-emerald-500/10",
              removed && "bg-red-500/10"
            )}
          >
            <span className="w-8 shrink-0 text-right pr-2 text-muted-foreground/50 select-none">
              {i + 1}
            </span>
            <span className="w-5 shrink-0 text-center">
              {removed ? (
                <span className="text-red-500">-</span>
              ) : added ? (
                <span className="text-emerald-500">+</span>
              ) : changed ? (
                <span className="text-amber-500">~</span>
              ) : (
                " "
              )}
            </span>
            <span
              className={cn(
                "flex-1 whitespace-pre-wrap break-all px-1",
                removed && "text-red-500/70 line-through",
                added && "text-emerald-500/70",
                changed && !removed && !added && "text-amber-600 dark:text-amber-400"
              )}
            >
              {removed ? oldLine : newLine || " "}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function VersionHistory({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { selectedFileId, activeContent, setActiveContent } = useEditorStore();
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [loading, setLoading] = useState(false);
  const [previewRevision, setPreviewRevision] = useState<Revision | null>(null);
  const [diffRevision, setDiffRevision] = useState<Revision | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const fetchRevisions = useCallback(async () => {
    if (!selectedFileId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/files/${selectedFileId}/revisions`);
      if (res.ok) {
        const data = await res.json();
        setRevisions(data);
      }
    } catch (error) {
      console.error("Failed to fetch revisions:", error);
    } finally {
      setLoading(false);
    }
  }, [selectedFileId]);

  useEffect(() => {
    if (open) {
      fetchRevisions();
      setPreviewRevision(null);
      setDiffRevision(null);
    }
  }, [open, fetchRevisions]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleRestore = (revision: Revision) => {
    setActiveContent(revision.content);
    toast.success("Version restored");
    onOpenChange(false);
  };

  const showDiff = (revision: Revision) => {
    setDiffRevision(diffRevision?.id === revision.id ? null : revision);
  };

  const getPreviewContent = () => {
    if (previewRevision) return previewRevision.content;
    return activeContent;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HistoryIcon className="h-5 w-5 text-emerald-500" />
            Version History
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 flex gap-4 overflow-hidden">
          {/* Timeline */}
          <div className="w-72 shrink-0 border-r overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-8 text-muted-foreground text-sm">
                Loading revisions...
              </div>
            ) : revisions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground text-sm">
                <HistoryIcon className="h-8 w-8 mb-2 opacity-40" />
                <p>No revisions yet</p>
                <p className="text-xs mt-1">Save the file to create revisions</p>
              </div>
            ) : (
              <div className="relative py-2">
                {/* Connecting line */}
                <div className="absolute left-[19px] top-8 bottom-4 w-px bg-border" />

                {revisions.map((revision, idx) => (
                  <div key={revision.id} className="relative px-4 py-2">
                    {/* Timeline dot */}
                    <div
                      className={cn(
                        "absolute left-[15px] top-4 h-[10px] w-[10px] rounded-full border-2 z-10",
                        previewRevision?.id === revision.id
                          ? "bg-emerald-500 border-emerald-500"
                          : diffRevision?.id === revision.id
                            ? "bg-amber-500 border-amber-500"
                            : idx === 0
                              ? "bg-emerald-500/50 border-emerald-500"
                              : "bg-background border-muted-foreground/30"
                      )}
                    />

                    <button
                      className={cn(
                        "w-full text-left rounded-lg p-2 transition-colors",
                        previewRevision?.id === revision.id
                          ? "bg-emerald-500/10"
                          : "hover:bg-accent/50"
                      )}
                      onClick={() => setPreviewRevision(revision)}
                    >
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                        <ClockIcon className="h-3 w-3" />
                        <span>{formatDate(revision.createdAt)}</span>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-muted-foreground/70 mb-1.5">
                        <span className="flex items-center gap-0.5">
                          <TypeIcon className="h-2.5 w-2.5" />
                          {revision.content.length.toLocaleString()} chars
                        </span>
                        <span className="flex items-center gap-0.5">
                          <HashIcon className="h-2.5 w-2.5" />
                          {getWordCount(revision.content)} words
                        </span>
                      </div>

                      {expandedIds.has(revision.id) && (
                        <p className="text-xs text-muted-foreground/60 mt-1 line-clamp-3 bg-muted/50 rounded p-1.5">
                          {revision.content.substring(0, 200).trim() || "(empty)"}
                          {revision.content.length > 200 && "..."}
                        </p>
                      )}

                      <div className="flex items-center gap-1 mt-1.5">
                        <button
                          className="text-[10px] text-muted-foreground hover:text-foreground flex items-center gap-0.5 px-1 py-0.5 rounded hover:bg-muted/50"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleExpand(revision.id);
                          }}
                        >
                          {expandedIds.has(revision.id) ? (
                            <ChevronUpIcon className="h-2.5 w-2.5" />
                          ) : (
                            <ChevronDownIcon className="h-2.5 w-2.5" />
                          )}
                          Preview
                        </button>
                        <button
                          className="text-[10px] text-muted-foreground hover:text-foreground flex items-center gap-0.5 px-1 py-0.5 rounded hover:bg-muted/50"
                          onClick={(e) => {
                            e.stopPropagation();
                            showDiff(revision);
                          }}
                        >
                          <ArrowLeftRightIcon className="h-2.5 w-2.5" />
                          Diff
                        </button>
                        <button
                          className="text-[10px] text-emerald-500 hover:text-emerald-400 flex items-center gap-0.5 px-1 py-0.5 rounded hover:bg-emerald-500/10"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRestore(revision);
                          }}
                        >
                          <RotateCcwIcon className="h-2.5 w-2.5" />
                          Restore
                        </button>
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Preview / Diff Panel */}
          <div className="flex-1 overflow-hidden flex flex-col min-w-0">
            {diffRevision ? (
              <>
                <div className="flex items-center justify-between px-3 py-2 border-b shrink-0">
                  <span className="text-xs font-medium flex items-center gap-1.5">
                    <ArrowLeftRightIcon className="h-3.5 w-3.5 text-amber-500" />
                    Diff: {formatDate(diffRevision.createdAt)} → Current
                  </span>
                </div>
                <div className="flex-1 overflow-auto p-3 bg-muted/20">
                  <DiffView oldContent={diffRevision.content} newContent={activeContent} />
                </div>
              </>
            ) : previewRevision ? (
              <>
                <div className="flex items-center justify-between px-3 py-2 border-b shrink-0">
                  <span className="text-xs font-medium flex items-center gap-1.5">
                    <FileTextIcon className="h-3.5 w-3.5 text-emerald-500" />
                    {formatDate(previewRevision.createdAt)}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs gap-1 text-emerald-500 hover:text-emerald-400"
                    onClick={() => handleRestore(previewRevision)}
                  >
                    <RotateCcwIcon className="h-3 w-3" />
                    Restore
                  </Button>
                </div>
                <ScrollArea className="flex-1">
                  <pre className="text-xs p-3 whitespace-pre-wrap font-mono break-words text-muted-foreground leading-relaxed">
                    {getPreviewContent() || "(empty)"}
                  </pre>
                </ScrollArea>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
                <div className="text-center">
                  <FileTextIcon className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p>Select a revision to preview</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
