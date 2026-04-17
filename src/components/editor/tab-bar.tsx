"use client";

import React, { useCallback, useRef, useEffect } from "react";
import { useEditorStore } from "@/store/editor-store";
import { cn } from "@/lib/utils";
import { XIcon, PlusIcon, FileTextIcon } from "lucide-react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

export default function TabBar() {
  const {
    openFiles,
    selectedFileId,
    files,
    unsavedFiles,
    selectFile,
    closeFile,
    closeOtherTabs,
    closeAllTabs,
    createFile,
  } = useEditorStore();

  const scrollRef = useRef<HTMLDivElement>(null);
  const activeTabRef = useRef<HTMLButtonElement>(null);

  // Scroll active tab into view
  useEffect(() => {
    if (activeTabRef.current && scrollRef.current) {
      const tab = activeTabRef.current;
      const container = scrollRef.current;
      const tabLeft = tab.offsetLeft;
      const tabRight = tabLeft + tab.offsetWidth;
      const scrollLeft = container.scrollLeft;
      const scrollRight = scrollLeft + container.offsetWidth;

      if (tabLeft < scrollLeft) {
        container.scrollTo({ left: tabLeft - 8, behavior: "smooth" });
      } else if (tabRight > scrollRight) {
        container.scrollTo({ left: tabRight - container.offsetWidth + 8, behavior: "smooth" });
      }
    }
  }, [selectedFileId]);

  const handleTabClick = useCallback(
    (fileId: string) => {
      if (fileId !== selectedFileId) {
        selectFile(fileId);
      }
    },
    [selectedFileId, selectFile]
  );

  const handleTabMiddleClick = useCallback(
    (e: React.MouseEvent, fileId: string) => {
      if (e.button === 1) {
        // Middle click
        e.preventDefault();
        closeFile(fileId);
      }
    },
    [closeFile]
  );

  const handleTabClose = useCallback(
    (e: React.MouseEvent, fileId: string) => {
      e.stopPropagation();
      closeFile(fileId);
    },
    [closeFile]
  );

  const handleNewFile = useCallback(() => {
    createFile("untitled.md");
  }, [createFile]);

  const getFileName = useCallback(
    (fileId: string) => {
      const file = files.find((f) => f.id === fileId);
      return file?.name || "Unknown";
    },
    [files]
  );

  if (openFiles.length === 0) return null;

  return (
    <div className="flex items-center h-9 bg-muted/50 border-b shrink-0 select-none shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">
      {/* Scrollable tab list */}
      <div
        ref={scrollRef}
        className="flex-1 flex items-center overflow-x-auto scrollbar-none"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {openFiles.map((fileId) => {
          const isActive = fileId === selectedFileId;
          const isUnsaved = unsavedFiles.has(fileId);
          const fileName = getFileName(fileId);

          return (
            <ContextMenu key={fileId}>
              <ContextMenuTrigger asChild>
                <button
                  ref={isActive ? activeTabRef : undefined}
                  className={cn(
                    "group relative flex items-center gap-1.5 h-full px-3 text-xs whitespace-nowrap transition-colors duration-150 min-w-0 max-w-[180px] shrink-0",
                    isActive
                      ? "bg-background text-foreground relative after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[3px] after:bg-gradient-to-r after:from-emerald-400 after:to-emerald-500"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/50 border-l border-border/50",
                    "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  )}
                  onClick={() => handleTabClick(fileId)}
                  onMouseDown={(e) => handleTabMiddleClick(e, fileId)}
                >
                  {/* Unsaved indicator dot */}
                  <span
                    className={cn(
                      "shrink-0 h-[6px] w-[6px] rounded-full transition-opacity duration-150",
                      isUnsaved
                        ? "bg-amber-400 opacity-100"
                        : "opacity-0"
                    )}
                  />

                  {/* File icon */}
                  <FileTextIcon
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      isActive ? "text-emerald-500" : "text-muted-foreground/60"
                    )}
                  />

                  {/* File name */}
                  <span className="truncate">{fileName}</span>

                  {/* Close button - shows on hover and for active tab */}
                  <span
                    className={cn(
                      "shrink-0 ml-0.5 flex items-center justify-center h-5 w-5 rounded transition-opacity duration-100",
                      "hover:bg-destructive/10",
                      isActive
                        ? "opacity-70 group-hover:opacity-100"
                        : "opacity-0 group-hover:opacity-70"
                    )}
                    onClick={(e) => handleTabClose(e, fileId)}
                    role="button"
                    aria-label={`Close ${fileName}`}
                    tabIndex={-1}
                  >
                    <XIcon className="h-3 w-3" />
                  </span>
                </button>
              </ContextMenuTrigger>
              <ContextMenuContent>
                <ContextMenuItem onClick={() => closeFile(fileId)}>
                  Close
                </ContextMenuItem>
                <ContextMenuItem onClick={() => closeOtherTabs(fileId)}>
                  Close Others
                </ContextMenuItem>
                <ContextMenuItem onClick={closeAllTabs}>
                  Close All
                </ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem onClick={() => selectFile(fileId)}>
                  Reveal in Explorer
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          );
        })}
      </div>

      {/* New file button */}
      <button
        className="flex items-center justify-center h-full w-9 shrink-0 text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors duration-150"
        onClick={handleNewFile}
        title="New File (Ctrl+N)"
      >
        <PlusIcon className="h-4 w-4" />
      </button>
    </div>
  );
}
