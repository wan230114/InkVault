"use client";

import React, { useCallback, useMemo, useRef, useEffect, useState } from "react";
import { useEditorStore } from "@/store/editor-store";
import { cn } from "@/lib/utils";

export default function Minimap() {
  const { activeContent, selectedFileId } = useEditorStore();
  const minimapRef = useRef<HTMLDivElement>(null);
  const [scrollRatio, setScrollRatio] = useState(0);
  const [visibleRatio, setVisibleRatio] = useState(0);
  const lastContentRef = useRef(activeContent);

  // Parse lines for minimap
  const lines = useMemo(() => {
    if (!activeContent) return [];
    return activeContent.split("\n");
  }, [activeContent]);

  // Listen for editor scroll events
  useEffect(() => {
    const updateScroll = () => {
      const textarea = document.querySelector(
        ".editor-textarea textarea"
      ) as HTMLTextAreaElement | null;
      if (!textarea) return;

      const scrollableHeight = textarea.scrollHeight - textarea.clientHeight;
      if (scrollableHeight > 0) {
        setScrollRatio(textarea.scrollTop / scrollableHeight);
        setVisibleRatio(textarea.clientHeight / textarea.scrollHeight);
      }
    };

    // Poll for scroll position (since we can't directly observe the textarea)
    const interval = setInterval(updateScroll, 100);
    window.addEventListener("scroll", updateScroll, true);

    return () => {
      clearInterval(interval);
      window.removeEventListener("scroll", updateScroll, true);
    };
  }, []);

  // Click to scroll editor
  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const textarea = document.querySelector(
        ".editor-textarea textarea"
      ) as HTMLTextAreaElement | null;
      if (!textarea || !minimapRef.current) return;

      const rect = minimapRef.current.getBoundingClientRect();
      const clickY = e.clientY - rect.top;
      const ratio = clickY / rect.height;

      const scrollableHeight = textarea.scrollHeight - textarea.clientHeight;
      textarea.scrollTop = ratio * scrollableHeight;
    },
    []
  );

  if (!selectedFileId || lines.length === 0) return null;

  // Max lines to render for performance
  const MAX_LINES = 200;
  const step = Math.max(1, Math.floor(lines.length / MAX_LINES));
  const displayLines = lines.filter((_, i) => i % step === 0);

  // Viewport indicator position
  const viewportTop = scrollRatio * 100;
  const viewportHeight = visibleRatio * 100;

  return (
    <div
      ref={minimapRef}
      className="minimap-canvas w-[52px] shrink-0 bg-muted/30 border-l overflow-hidden select-none cursor-pointer relative"
      onClick={handleClick}
    >
      {/* Lines */}
      <div className="py-1 px-1">
        {displayLines.map((line, idx) => {
          const indent = line.search(/\S|$/);
          const contentLength = Math.min(line.trim().length, 40);
          const lineWidth = Math.max(4, contentLength);

          // Color based on line type
          let barColor = "bg-muted-foreground/15";
          if (line.startsWith("#")) barColor = "bg-emerald-500/30";
          else if (line.startsWith("-") || line.startsWith("*")) barColor = "bg-emerald-500/20";
          else if (line.startsWith(">")) barColor = "bg-amber-500/20";
          else if (line.startsWith("```")) barColor = "bg-purple-500/20";
          else if (line.trim().length > 0) barColor = "bg-foreground/20";

          return (
            <div
              key={idx}
              className="h-[2px] mb-[1px] rounded-full"
              style={{
                width: `${(lineWidth / 40) * 100}%`,
                marginLeft: `${Math.min(indent * 1.5, 20)}px`,
                backgroundColor: "var(--minimap-bar-color, currentColor)",
              }}
            >
              <div className={cn("h-full rounded-full w-full", barColor)} />
            </div>
          );
        })}
      </div>

      {/* Viewport indicator */}
      <div
        className="absolute left-0 right-0 border-y border-emerald-500/30 bg-emerald-500/5 pointer-events-none transition-[top,height] duration-75"
        style={{
          top: `${viewportTop}%`,
          height: `${Math.max(viewportHeight, 3)}%`,
        }}
      />
    </div>
  );
}
