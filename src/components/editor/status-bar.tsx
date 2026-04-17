"use client";

import React from "react";
import {
  FileTextIcon,
  TypeIcon,
  AlignLeftIcon,
  ClockIcon,
  CircleDotIcon,
} from "lucide-react";

interface StatusBarProps {
  content: string;
  isDirty: boolean;
  selectedFileId: string | null;
}

export default function StatusBar({
  content,
  isDirty,
  selectedFileId,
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
      <div className="flex items-center justify-between px-3 py-1 border-t text-xs text-muted-foreground bg-muted/30">
        <div className="flex items-center gap-3">
          <span>No file selected</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <FileTextIcon className="h-3 w-3" />
            Markdown
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between px-3 py-1 border-t text-xs text-muted-foreground bg-muted/30">
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1" title="Lines">
          <AlignLeftIcon className="h-3 w-3" />
          {formatNumber(lines)} lines
        </span>
        <span className="text-border">|</span>
        <span className="flex items-center gap-1" title="Characters">
          <TypeIcon className="h-3 w-3" />
          {formatNumber(characters)} chars
        </span>
        <span className="text-border">|</span>
        <span className="flex items-center gap-1" title="Words">
          <FileTextIcon className="h-3 w-3" />
          {formatNumber(words)} words
        </span>
        <span className="text-border">|</span>
        <span className="flex items-center gap-1" title="Reading time">
          <ClockIcon className="h-3 w-3" />
          {readingTime} min read
        </span>
      </div>
      <div className="flex items-center gap-3">
        {isDirty ? (
          <span className="flex items-center gap-1 text-amber-500">
            <CircleDotIcon className="h-3 w-3" />
            Modified
          </span>
        ) : (
          <span className="flex items-center gap-1 text-emerald-500">
            <CircleDotIcon className="h-3 w-3" />
            Saved
          </span>
        )}
        <span className="text-border">|</span>
        <span className="flex items-center gap-1">
          <FileTextIcon className="h-3 w-3" />
          Markdown
        </span>
      </div>
    </div>
  );
}
