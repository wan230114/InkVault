"use client";

import React, { useMemo, useCallback, useRef, useEffect } from "react";
import { useEditorStore } from "@/store/editor-store";
import { cn } from "@/lib/utils";
import {
  HistoryIcon,
  RotateCcwIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  XIcon,
} from "lucide-react";

function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diffMs = now - timestamp;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffSec < 10) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffMin < 60) return `${diffMin} min ago`;
  if (diffHr < 24) return `${diffHr} hour${diffHr > 1 ? "s" : ""} ago`;
  if (diffDay < 7) return `${diffDay} day${diffDay > 1 ? "s" : ""} ago`;
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface HistoryPanelProps {
  open: boolean;
  onClose: () => void;
}

export default function HistoryPanel({ open, onClose }: HistoryPanelProps) {
  const {
    selectedFileId,
    activeContent,
    fileHistory,
    historyIndex,
    restoreHistory,
    undoHistory,
    redoHistory,
  } = useEditorStore();

  const scrollRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLDivElement>(null);

  // Get history entries for the current file
  const currentFileHistory = useMemo(() => {
    if (!selectedFileId) return [];
    return fileHistory
      .map((entry, index) => ({ ...entry, index }))
      .filter((entry) => entry.fileId === selectedFileId)
      .reverse();
  }, [fileHistory, selectedFileId]);

  // Auto-scroll to current entry
  useEffect(() => {
    if (open && currentRef.current && scrollRef.current) {
      currentRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [open, historyIndex]);

  const handleRestore = useCallback(
    (index: number) => {
      restoreHistory(index);
    },
    [restoreHistory]
  );

  const handleUndo = useCallback(() => {
    undoHistory();
  }, [undoHistory]);

  const handleRedo = useCallback(() => {
    redoHistory();
  }, [redoHistory]);

  const getDiffPreview = useCallback(
    (entry: typeof currentFileHistory[0]) => {
      const content = entry.content;
      const lineCount = content.split("\n").length;
      const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
      return { lineCount, wordCount, charCount: content.length };
    },
    []
  );

  if (!open) return null;

  return (
    <div className="absolute top-0 right-0 bottom-0 w-72 bg-background border-l border-border/60 shadow-lg z-30 flex flex-col animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-border/50 shrink-0">
        <div className="flex items-center gap-2">
          <HistoryIcon className="h-4 w-4 text-emerald-500" />
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/60">
            History
          </span>
          <span className="inline-flex items-center text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded-full">
            {currentFileHistory.length}
          </span>
        </div>
        <button
          className="h-5 w-5 flex items-center justify-center rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-all duration-150"
          onClick={onClose}
          title="Close history"
        >
          <XIcon className="h-3 w-3" />
        </button>
      </div>

      {/* Undo / Redo buttons */}
      <div className="flex items-center gap-1 px-3 py-2 border-b border-border/30 shrink-0">
        <button
          className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground px-2 py-1 rounded hover:bg-accent transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed"
          onClick={handleUndo}
          disabled={historyIndex <= 0}
          title="Undo (Ctrl+Z)"
        >
          <RotateCcwIcon className="h-3 w-3" />
          Undo
        </button>
        <button
          className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground px-2 py-1 rounded hover:bg-accent transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed"
          onClick={handleRedo}
          disabled={historyIndex >= fileHistory.length - 1}
          title="Redo (Ctrl+Shift+Z)"
        >
          <RotateCcwIcon className="h-3 w-3 rotate-180" />
          Redo
        </button>
      </div>

      {/* Timeline */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto py-2 px-2">
        {!selectedFileId ? (
          <div className="text-center py-8 text-muted-foreground text-xs">
            <HistoryIcon className="h-6 w-6 mx-auto mb-2 opacity-40" />
            <p>No file selected</p>
          </div>
        ) : currentFileHistory.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-xs">
            <HistoryIcon className="h-6 w-6 mx-auto mb-2 opacity-40" />
            <p>No history yet</p>
            <p className="text-[10px] mt-1 text-muted-foreground/60">
              Save the file to create snapshots
            </p>
          </div>
        ) : (
          <div className="relative">
            {/* Connecting line */}
            <div className="absolute left-[14px] top-4 bottom-4 w-px bg-border/60" />

            {currentFileHistory.map((entry, displayIdx) => {
              const isCurrent = entry.index === historyIndex;
              const diff = getDiffPreview(entry);

              return (
                <div
                  key={entry.index}
                  ref={isCurrent ? currentRef : undefined}
                  className="relative px-3 py-2"
                >
                  {/* Timeline dot */}
                  <div
                    className={cn(
                      "absolute left-[10px] top-4 h-[9px] w-[9px] rounded-full border-2 z-10 transition-colors",
                      isCurrent
                        ? "bg-emerald-500 border-emerald-500 shadow-sm shadow-emerald-500/30"
                        : "bg-background border-muted-foreground/30"
                    )}
                  />

                  <button
                    className={cn(
                      "w-full text-left rounded-lg p-2 transition-all duration-150",
                      isCurrent
                        ? "bg-emerald-500/10 border border-emerald-500/20"
                        : "hover:bg-accent/50 border border-transparent"
                    )}
                    onClick={() => handleRestore(entry.index)}
                    title="Click to restore this version"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mb-1">
                      <span className={isCurrent ? "text-emerald-500 font-medium" : ""}>
                        {formatRelativeTime(entry.timestamp)}
                      </span>
                      {isCurrent && (
                        <span className="text-[9px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1 py-0.5 rounded font-medium">
                          Current
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground/70">
                      <span>{diff.lineCount} lines</span>
                      <span className="text-border">·</span>
                      <span>{diff.charCount.toLocaleString()} chars</span>
                      <span className="text-border">·</span>
                      <span>{diff.wordCount} words</span>
                    </div>

                    {/* Content preview */}
                    <p className="text-[10px] text-muted-foreground/50 mt-1 line-clamp-2 font-mono leading-relaxed">
                      {entry.content.substring(0, 120).trim() || "(empty)"}
                      {entry.content.length > 120 && "..."}
                    </p>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer hint */}
      <div className="px-3 py-2 border-t border-border/30 text-[10px] text-muted-foreground/50 shrink-0">
        <div className="flex items-center gap-3">
          <span>
            <kbd className="font-mono bg-muted px-1 py-0.5 rounded text-[9px]">Ctrl+Z</kbd> Undo
          </span>
          <span>
            <kbd className="font-mono bg-muted px-1 py-0.5 rounded text-[9px]">Ctrl+Shift+Z</kbd> Redo
          </span>
        </div>
      </div>
    </div>
  );
}
