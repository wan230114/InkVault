"use client";

import React, { useMemo, useEffect, useState, useCallback, useRef } from "react";
import { useEditorStore } from "@/store/editor-store";
import { cn } from "@/lib/utils";
import { ListIcon, ChevronRightIcon } from "lucide-react";

interface TocHeading {
  id: string;
  level: number;
  text: string;
}

interface TableOfContentsProps {
  previewScrollRef?: React.MutableRefObject<HTMLDivElement | null>;
}

export default function TableOfContents({ previewScrollRef }: TableOfContentsProps) {
  const { activeContent, tocVisible, setTocVisible } = useEditorStore();
  const [activeId, setActiveId] = useState<string>("");
  const [collapsed, setCollapsed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Parse headings from markdown
  const headings = useMemo<TocHeading[]>(() => {
    if (!activeContent.trim()) return [];
    const regex = /^#{1,6}\s+(.+)$/gm;
    const result: TocHeading[] = [];
    let match;
    const idCounters: Record<string, number> = {};
    while ((match = regex.exec(activeContent)) !== null) {
      const level = match[0].indexOf("#") + 1;
      const text = match[1].trim();
      // Create a slug-like id
      const baseSlug = text
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-");
      idCounters[baseSlug] = (idCounters[baseSlug] || 0) + 1;
      const id = idCounters[baseSlug] > 1 ? `${baseSlug}-${idCounters[baseSlug]}` : baseSlug;
      result.push({ id, level, text });
    }
    return result;
  }, [activeContent]);

  // IntersectionObserver to track active heading
  useEffect(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    const previewEl = previewScrollRef?.current;
    if (!previewEl || headings.length === 0) return;

    const headingElements = previewEl.querySelectorAll("h1, h2, h3, h4, h5, h6");
    if (headingElements.length === 0) return;

    // Assign IDs to heading elements so we can scroll to them
    headingElements.forEach((el, idx) => {
      if (headings[idx]) {
        el.id = headings[idx].id;
      }
    });

    const observer = new IntersectionObserver(
      (entries) => {
        // Find the first heading that is intersecting from the top
        const visibleEntries = entries.filter((e) => e.isIntersecting);
        if (visibleEntries.length > 0) {
          // Use the first visible one that's closest to the top
          const topEntry = visibleEntries.reduce((a, b) =>
            a.boundingClientRect.top < b.boundingClientRect.top ? a : b
          );
          setActiveId(topEntry.target.id);
        }
      },
      {
        root: previewEl,
        rootMargin: "-64px 0px -70% 0px",
        threshold: 0,
      }
    );

    headingElements.forEach((el) => observer.observe(el));
    observerRef.current = observer;

    return () => {
      observer.disconnect();
    };
  }, [headings, activeContent, previewScrollRef]);

  const scrollToHeading = useCallback(
    (id: string) => {
      const previewEl = previewScrollRef?.current;
      if (!previewEl) return;

      // Ensure heading has the id
      const headingsInPreview = previewEl.querySelectorAll("h1, h2, h3, h4, h5, h6");
      headingsInPreview.forEach((el, idx) => {
        if (headings[idx]) {
          el.id = headings[idx].id;
        }
      });

      const target = Array.from(headingsInPreview).find((el) => el.id === id);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [headings, previewScrollRef]
  );

  if (headings.length === 0) return null;

  const minLevel = Math.min(...headings.map((h) => h.level));

  return (
    <div
      className={cn(
        "w-52 shrink-0 border-l-2 bg-background dark:bg-background/50 flex flex-col transition-all duration-200",
        !tocVisible && "w-0 border-l-0 overflow-hidden"
      )}
      ref={containerRef}
    >
      {/* TOC Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-border/50 shrink-0">
        <div className="flex items-center gap-2 text-xs font-bold text-foreground dark:text-foreground/90 uppercase tracking-wider">
          <ListIcon className="h-4 w-4 text-emerald-500" />
          <span>Outline</span>
          <span className="inline-flex items-center text-[11px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full">
            {headings.length}
          </span>
        </div>
        <button
          className="h-5 w-5 flex items-center justify-center rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
          onClick={() => setTocVisible(!tocVisible)}
          title="Toggle TOC"
        >
          <ChevronRightIcon
            className={cn(
              "h-3.5 w-3.5 transition-transform duration-200",
              !tocVisible && "rotate-180"
            )}
          />
        </button>
      </div>

      {/* TOC List */}
      {tocVisible && (
        <div className="flex-1 overflow-y-auto py-2 px-2">
          {headings.map((heading) => {
            const indent = (heading.level - minLevel) * 12;
            const isActive = activeId === heading.id;

            return (
              <button
                key={heading.id}
                className={cn(
                  "w-full text-left px-2 py-1.5 text-xs rounded-sm truncate transition-colors duration-100",
                  "hover:text-emerald-500 hover:bg-emerald-500/5 dark:hover:text-muted-foreground",
                  isActive
                    ? "text-emerald-500 font-medium bg-emerald-500/5"
                    : "text-muted-foreground dark:text-muted-foreground/70"
                )}
                style={{ paddingLeft: `${indent + 8}px` }}
                onClick={() => scrollToHeading(heading.id)}
                title={heading.text}
              >
                {heading.text}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
