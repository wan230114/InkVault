"use client";

import React from "react";
import { useEditorStore, type CursorPosition } from "@/store/editor-store";
import {
  FileTextIcon,
  TypeIcon,
  AlignLeftIcon,
  ClockIcon,
  CircleDotIcon,
  MousePointer2Icon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface StatusBarProps {
  content: string;
  isDirty: boolean;
  selectedFileId: string | null;
  cursorPosition: CursorPosition;
  selectionLength: number;
  onStatsClick?: () => void;
}

function StatusBarItem({ children, title, onClick }: { children: React.ReactNode; title?: string; onClick?: () => void }) {
  return (
    <span
      className={cn(
        "flex items-center gap-1 text-muted-foreground/80 transition-colors duration-150",
        onClick ? "cursor-pointer hover:text-foreground/60" : "hover:text-foreground/60"
      )}
      title={title}
      onClick={onClick}
    >
      {children}
    </span>
  );
}

function StatusBarSeparator() {
  return <span className="text-border/50 mx-0.5">|</span>;
}

export default function StatusBar({
  content,
  isDirty,
  selectedFileId,
  cursorPosition,
  selectionLength,
  onStatsClick,
}: StatusBarProps) {
  const lines = content.split("\n").length;
  const characters = content.length;
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const readingTime = Math.max(1, Math.ceil(words / 200));

  const formatNumber = (n: number) => {
    return n.toLocaleString();
  };

  if (!selectedFileId) {
    return (
      <div className="flex items-center justify-between px-4 py-1.5 border-t border-border/50 text-xs text-muted-foreground bg-muted/60 backdrop-blur-sm border-l-2 border-emerald-500/30">
        <div className="flex items-center gap-3">
          <span>No file selected</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="bg-muted px-2 py-0.5 rounded-full text-xs font-medium">
            Markdown
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between px-5 py-2 border-t border-border/50 text-xs text-muted-foreground bg-muted/60 backdrop-blur-sm border-l-2 border-emerald-500/30">
      <div className="flex items-center gap-3">
        <StatusBarItem title={`${lines} lines`}>
          <AlignLeftIcon className="h-3 w-3" />
          <span className="font-medium">{formatNumber(lines)}</span> lines
        </StatusBarItem>
        <StatusBarSeparator />
        <StatusBarItem title={`${characters} characters`}>
          <TypeIcon className="h-3 w-3" />
          <span className="font-medium">{formatNumber(characters)}</span> chars
        </StatusBarItem>
        <StatusBarSeparator />
        <StatusBarItem title={`${words} words — click for statistics`} onClick={onStatsClick}>
          <FileTextIcon className="h-3 w-3" />
          <span className="font-medium">{formatNumber(words)}</span> words
        </StatusBarItem>
        <StatusBarSeparator />
        <StatusBarItem title={`~${readingTime} min reading time`}>
          <ClockIcon className="h-3 w-3" />
          <span className="font-medium">{readingTime}</span> min read
        </StatusBarItem>
        {selectionLength > 0 && (
          <>
            <StatusBarSeparator />
            <StatusBarItem title={`${selectionLength} characters selected`}>
              <MousePointer2Icon className="h-3 w-3" />
              Sel: {selectionLength} chars
            </StatusBarItem>
          </>
        )}
      </div>
      <div className="flex items-center gap-3">
        {/* Cursor position */}
        <StatusBarItem title={`Line ${cursorPosition.line}, Column ${cursorPosition.col}`}>
          Ln <span className="font-medium">{cursorPosition.line}</span>:<span className="font-medium">{cursorPosition.col}</span>
        </StatusBarItem>
        <StatusBarSeparator />
        {isDirty ? (
          <StatusBarItem title="Unsaved changes">
            <span className="flex items-center gap-1 text-amber-500">
              <CircleDotIcon className="h-3.5 w-3.5" />
              Modified
            </span>
          </StatusBarItem>
        ) : (
          <StatusBarItem title="All changes saved">
            <span className="inline-flex items-center gap-1 text-emerald-400 dark:text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-full">
              <CircleDotIcon className="h-3.5 w-3.5" />
              Saved
            </span>
          </StatusBarItem>
        )}
        <StatusBarSeparator />
        <span className="bg-muted dark:bg-foreground/10 px-2 py-0.5 rounded-full text-xs font-medium text-muted-foreground dark:text-foreground/70">
          Markdown
        </span>
      </div>
    </div>
  );
}
