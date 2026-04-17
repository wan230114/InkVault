"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { BoldIcon, ItalicIcon, CodeIcon, LinkIcon, CopyIcon, CheckIcon } from "lucide-react";

interface FloatingSelectionToolbarProps {
  onFormat: (type: "bold" | "italic" | "code" | "link" | "copy") => void;
}

export default function FloatingSelectionToolbar({ onFormat }: FloatingSelectionToolbarProps) {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [copied, setCopied] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isVisibleRef = useRef(false);

  const showToolbar = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }

    // Check if we have a text selection
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.rangeCount) {
      if (isVisibleRef.current) {
        hideTimerRef.current = setTimeout(() => {
          setVisible(false);
          isVisibleRef.current = false;
        }, 300);
      }
      return;
    }

    // Check if selection is within the editor textarea
    const range = selection.getRangeAt(0);
    const textarea = document.querySelector(".editor-textarea textarea") as HTMLTextAreaElement | null;
    if (!textarea) return;

    // Check if selection is inside the textarea
    if (!textarea.contains(range.startContainer) && !textarea.contains(range.endContainer)) {
      return;
    }

    // Get selection rect
    const rect = range.getBoundingClientRect();
    if (rect.width < 2) return;

    // Position above the selection
    const toolbarWidth = 200;
    const toolbarHeight = 36;
    let top = rect.top - toolbarHeight - 8 + window.scrollY;
    let left = rect.left + rect.width / 2 - toolbarWidth / 2 + window.scrollX;

    // Keep within viewport
    if (top < 0) top = rect.bottom + 8 + window.scrollY;
    if (left < 8) left = 8;
    if (left + toolbarWidth > window.innerWidth - 8) {
      left = window.innerWidth - toolbarWidth - 8;
    }

    setPosition({ top, left });
    setVisible(true);
    isVisibleRef.current = true;
  }, []);

  // Listen for selection changes
  useEffect(() => {
    let rafId: ReturnType<typeof requestAnimationFrame> | null = null;

    const handleSelectionChange = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(showToolbar);
    };

    document.addEventListener("selectionchange", handleSelectionChange);
    document.addEventListener("mouseup", handleSelectionChange);
    document.addEventListener("keyup", handleSelectionChange);

    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
      document.removeEventListener("mouseup", handleSelectionChange);
      document.removeEventListener("keyup", handleSelectionChange);
      if (rafId) cancelAnimationFrame(rafId);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [showToolbar]);

  // Auto-hide after 3 seconds
  useEffect(() => {
    if (!visible) return;

    const timer = setTimeout(() => {
      setVisible(false);
      isVisibleRef.current = false;
    }, 3000);

    return () => clearTimeout(timer);
  }, [visible]);

  const handleAction = useCallback(
    (type: "bold" | "italic" | "code" | "link" | "copy") => {
      if (type === "copy") {
        const selection = window.getSelection();
        if (selection) {
          navigator.clipboard.writeText(selection.toString()).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          });
        }
      } else {
        onFormat(type);
      }
    },
    [onFormat]
  );

  const buttons = [
    { type: "bold" as const, icon: <BoldIcon className="h-3.5 w-3.5" />, label: "Bold", shortcut: "B" },
    { type: "italic" as const, icon: <ItalicIcon className="h-3.5 w-3.5" />, label: "Italic", shortcut: "I" },
    { type: "code" as const, icon: <CodeIcon className="h-3.5 w-3.5" />, label: "Code", shortcut: "`" },
    { type: "link" as const, icon: <LinkIcon className="h-3.5 w-3.5" />, label: "Link", shortcut: "" },
    {
      type: "copy" as const,
      icon: copied ? <CheckIcon className="h-3.5 w-3.5 text-emerald-500" /> : <CopyIcon className="h-3.5 w-3.5" />,
      label: "Copy",
      shortcut: "",
    },
  ];

  return (
    <div
      ref={toolbarRef}
      className={cn(
        "floating-selection-toolbar fixed z-50 flex items-center gap-0.5 px-1.5 py-1 rounded-lg border shadow-lg",
        "bg-background/90 backdrop-blur-md border-border/60",
        "transition-opacity duration-150",
        visible ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      )}
      style={{ top: position.top, left: position.left }}
    >
      {buttons.map(({ type, icon, label, shortcut }) => (
        <button
          key={type}
          className={cn(
            "h-7 w-7 flex items-center justify-center rounded-md text-muted-foreground",
            "hover:text-foreground hover:bg-accent/80 transition-colors",
            "text-xs font-mono font-bold"
          )}
          onClick={() => handleAction(type)}
          title={label}
          onMouseDown={(e) => e.preventDefault()}
        >
          {shortcut ? (
            <span className="text-xs">{shortcut}</span>
          ) : (
            icon
          )}
        </button>
      ))}
    </div>
  );
}
