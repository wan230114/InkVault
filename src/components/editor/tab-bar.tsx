"use client";

import React, { useCallback, useRef, useEffect, useState } from "react";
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

  // Drag-and-drop state
  const [draggedTabId, setDraggedTabId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [dropPosition, setDropPosition] = useState<"left" | "right">("right");
  const touchStartRef = useRef<{ x: number; y: number; id: string } | null>(null);
  const [isDraggingTouch, setIsDraggingTouch] = useState(false);
  const [touchDropTarget, setTouchDropTarget] = useState<string | null>(null);

  // Drag handlers
  const handleDragStart = useCallback((e: React.DragEvent, fileId: string) => {
    setDraggedTabId(fileId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", fileId);
    // Add slight delay to allow the drag image to render before applying opacity
    requestAnimationFrame(() => {
      (e.target as HTMLElement).style.opacity = "0.5";
    });
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, fileId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (draggedTabId && draggedTabId !== fileId) {
      setDropTargetId(fileId);
      const tabEl = e.currentTarget as HTMLElement;
      const rect = tabEl.getBoundingClientRect();
      const midX = rect.left + rect.width / 2;
      setDropPosition(e.clientX < midX ? "left" : "right");
    }
  }, [draggedTabId]);

  const handleDragEnd = useCallback((e: React.DragEvent) => {
    (e.target as HTMLElement).style.opacity = "1";
    setDraggedTabId(null);
    setDropTargetId(null);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    (e.target as HTMLElement).style.opacity = "1";
    if (!draggedTabId || draggedTabId === targetId) {
      setDraggedTabId(null);
      setDropTargetId(null);
      return;
    }
    const store = useEditorStore.getState();
    const fromIndex = store.openFiles.indexOf(draggedTabId);
    const toIndex = store.openFiles.indexOf(targetId);
    if (fromIndex !== -1 && toIndex !== -1) {
      const adjustedToIndex = dropPosition === "right" && fromIndex < toIndex
        ? toIndex
        : dropPosition === "left" && fromIndex > toIndex
        ? toIndex
        : dropPosition === "right" && fromIndex > toIndex
        ? toIndex + 1
        : toIndex;
      store.reorderTabs(fromIndex, Math.min(adjustedToIndex, store.openFiles.length - 1));
    }
    setDraggedTabId(null);
    setDropTargetId(null);
  }, [draggedTabId, dropPosition]);

  // Touch drag handlers for mobile
  const handleTouchStart = useCallback((e: React.TouchEvent, fileId: string) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, id: fileId };
    setIsDraggingTouch(false);
    setTouchDropTarget(null);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const touch = e.touches[0];
    const dx = Math.abs(touch.clientX - touchStartRef.current.x);
    const dy = Math.abs(touch.clientY - touchStartRef.current.y);
    // Start drag after 10px horizontal movement
    if (dx > 10 && dx > dy) {
      setIsDraggingTouch(true);
      setDraggedTabId(touchStartRef.current.id);
      // Find the tab under the touch point
      const tabButtons = document.querySelectorAll('[data-tab-id]');
      tabButtons.forEach((btn) => {
        const rect = btn.getBoundingClientRect();
        if (touch.clientX >= rect.left && touch.clientX <= rect.right) {
          const id = (btn as HTMLElement).dataset.tabId;
          if (id && id !== touchStartRef.current.id) {
            setTouchDropTarget(id);
            setDropTargetId(id);
            const midX = rect.left + rect.width / 2;
            setDropPosition(touch.clientX < midX ? "left" : "right");
          }
        }
      });
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (isDraggingTouch && draggedTabId && touchDropTarget) {
      const store = useEditorStore.getState();
      const fromIndex = store.openFiles.indexOf(draggedTabId);
      const toIndex = store.openFiles.indexOf(touchDropTarget);
      if (fromIndex !== -1 && toIndex !== -1) {
        store.reorderTabs(fromIndex, toIndex);
      }
    }
    setDraggedTabId(null);
    setDropTargetId(null);
    setTouchDropTarget(null);
    setIsDraggingTouch(false);
    touchStartRef.current = null;
  }, [isDraggingTouch, draggedTabId, touchDropTarget]);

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
                      ? "bg-emerald-500/8 text-foreground relative after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[3px] after:bg-gradient-to-r after:from-emerald-400 after:to-emerald-500"
                      : "text-muted-foreground/60 hover:text-foreground/80 hover:bg-muted/50 border-l border-border/50 transition-colors duration-150",
                    "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  )}
                  onClick={() => handleTabClick(fileId)}
                  onMouseDown={(e) => handleTabMiddleClick(e, fileId)}
                  draggable
                  data-tab-id={fileId}
                  onDragStart={(e) => handleDragStart(e, fileId)}
                  onDragOver={(e) => handleDragOver(e, fileId)}
                  onDragEnd={handleDragEnd}
                  onDrop={(e) => handleDrop(e, fileId)}
                  onTouchStart={(e) => handleTouchStart(e, fileId)}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                >
                  {/* Drop indicator line */}
                  {dropTargetId === fileId && draggedTabId !== fileId && (
                    <span className={cn(
                      "absolute top-0 bottom-0 w-0.5 bg-emerald-500 z-10",
                      dropPosition === "left" ? "left-0" : "right-0"
                    )} />
                  )}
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
                      "shrink-0 ml-0.5 inline-flex items-center justify-center h-5 w-5 rounded transition-all duration-150",
                      "hover:bg-destructive/10 hover:text-destructive",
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
