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
        "flex items-center gap-1 text-muted-foreground transition-colors duration-150",
        onClick ? "cursor-pointer hover:text-foreground" : "hover:text-foreground"
      )}
      title={title}
      onClick={onClick}
    >
      {children}
    </span>
  );
}

function StatusBarSeparator() {
  return <span className="text-border/60 mx-0.5">|</span>;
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
      <div className="flex items-center justify-between px-4 py-1.5 border-t text-xs text-muted-foreground bg-muted/30">
        <div className="flex items-center gap-5">
          <span>No file selected</span>
        </div>
        <div className="flex items-center gap-5">
          <span className="bg-muted px-2 py-0.5 rounded-full text-xs font-medium">
            Markdown
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between px-5 py-2 border-t text-xs text-muted-foreground bg-muted/30">
      <div className="flex items-center gap-5">
        <StatusBarItem title={`${lines} lines`}>
          <AlignLeftIcon className="h-3 w-3" />
          {formatNumber(lines)} lines
        </StatusBarItem>
        <StatusBarSeparator />
        <StatusBarItem title={`${characters} characters`}>
          <TypeIcon className="h-3 w-3" />
          {formatNumber(characters)} chars
        </StatusBarItem>
        <StatusBarSeparator />
        <StatusBarItem title={`${words} words — click for statistics`} onClick={onStatsClick}>
          <FileTextIcon className="h-3 w-3" />
          {formatNumber(words)} words
        </StatusBarItem>
        <StatusBarSeparator />
        <StatusBarItem title={`~${readingTime} min reading time`}>
          <ClockIcon className="h-3 w-3" />
          {readingTime} min read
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
      <div className="flex items-center gap-5">
        {/* Cursor position */}
        <StatusBarItem title={`Line ${cursorPosition.line}, Column ${cursorPosition.col}`}>
          Ln {cursorPosition.line}:{cursorPosition.col}
        </StatusBarItem>
        <StatusBarSeparator />
        {isDirty ? (
          <StatusBarItem title="Unsaved changes">
            <span className="flex items-center gap-1 text-amber-500">
              <CircleDotIcon className="h-3 w-3" />
              Modified
            </span>
          </StatusBarItem>
        ) : (
          <StatusBarItem title="All changes saved">
            <span className="flex items-center gap-1 text-emerald-500">
              <CircleDotIcon className="h-3 w-3" />
              Saved
            </span>
          </StatusBarItem>
        )}
        <StatusBarSeparator />
        <span className="bg-muted px-2 py-0.5 rounded-full text-xs font-medium">
          Markdown
        </span>
      </div>
    </div>
  );
}
