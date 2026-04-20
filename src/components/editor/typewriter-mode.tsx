"use client";

import React, { useMemo, useCallback, useEffect, useRef } from "react";
import { useEditorStore } from "@/store/editor-store";

interface TypewriterModeProps {
  children: React.ReactNode;
}

export default function TypewriterMode({ children }: TypewriterModeProps) {
  const { activeContent, cursorPosition, typewriterMode } = useEditorStore();
  const overlayRef = useRef<HTMLDivElement>(null);

  // Calculate which paragraph block the cursor is in
  const { activeParagraphStart, activeParagraphEnd } = useMemo(() => {
    if (!activeContent || !typewriterMode) {
      return { activeParagraphStart: 0, activeParagraphEnd: -1 };
    }

    const lines = activeContent.split("\n");
    const currentLine = cursorPosition.line - 1; // 0-indexed

    // Find paragraph boundaries (empty lines delimit paragraphs)
    let start = currentLine;
    let end = currentLine;

    // Find start of paragraph
    while (start > 0 && lines[start - 1].trim() !== "") {
      start--;
    }

    // Find end of paragraph
    while (end < lines.length - 1 && lines[end + 1].trim() !== "") {
      end++;
    }

    return { activeParagraphStart: start, activeParagraphEnd: end };
  }, [activeContent, cursorPosition.line, typewriterMode]);

  // Calculate line heights to build dim overlay
  const dimRegions = useMemo(() => {
    if (!typewriterMode || !activeContent) return [];

    const regions: Array<{ top: number; height: number }> = [];
    const lines = activeContent.split("\n");
    const lineHeight = 21.6; // approximate line-height in px for editor

    let inActiveRegion = false;

    for (let i = 0; i < lines.length; i++) {
      if (i === activeParagraphStart) {
        inActiveRegion = true;
      }
      if (i === activeParagraphEnd) {
        inActiveRegion = false;
        continue;
      }
      if (!inActiveRegion) {
        regions.push({ top: i * lineHeight, height: lineHeight });
      }
    }

    return regions;
  }, [activeContent, activeParagraphStart, activeParagraphEnd, typewriterMode]);

  if (!typewriterMode) {
    return <>{children}</>;
  }

  return (
    <div className="relative flex-1 min-w-0 w-full">
      {children}
      {/* Dimming overlay */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" ref={overlayRef}>
        {dimRegions.map((region, idx) => (
          <div
            key={idx}
            className="absolute left-0 right-0 bg-background/70 transition-all duration-300 ease-in-out"
            style={{
              top: `${region.top}px`,
              height: `${region.height}px`,
            }}
          />
        ))}
        {/* Active paragraph left accent */}
        <div
          className="absolute left-0 transition-all duration-300 ease-in-out border-l-2 border-emerald-500"
          style={{
            top: `${activeParagraphStart * 21.6}px`,
            height: `${(activeParagraphEnd - activeParagraphStart + 1) * 21.6}px`,
          }}
        />
      </div>
    </div>
  );
}
