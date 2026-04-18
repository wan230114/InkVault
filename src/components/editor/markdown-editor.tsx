"use client";

import React, { useCallback, useRef, useEffect, useState } from "react";
import { useEditorStore } from "@/store/editor-store";
import { cn } from "@/lib/utils";
import { Loader2Icon } from "lucide-react";
import { isSyncing, setSyncing, requestSyncFrame } from "@/lib/scroll-sync";

interface MarkdownEditorProps {
  onInsertLink: (link: string) => void;
}

export default function MarkdownEditor({ onInsertLink }: MarkdownEditorProps) {
  const {
    activeContent,
    setActiveContent,
    selectedFileId,
    isLoading,
    setCursorPosition,
    setSelectionLength,
    syncScroll,
    wordWrap,
    minimapVisible,
  } = useEditorStore();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const [activeLine, setActiveLine] = useState(1);
  // Sync scroll between editor and line numbers + preview
  const handleScroll = useCallback(() => {
    if (textareaRef.current && lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
    }

    // Sync scroll to preview (using shared lock to prevent loops)
    if (!syncScroll || isSyncing()) return;
    setSyncing(true);

    const editor = textareaRef.current;
    if (!editor) {
      setSyncing(false);
      return;
    }

    // Find the preview container via the page-level ref
    const scrollPercent =
      editor.scrollHeight - editor.clientHeight > 0
        ? editor.scrollTop / (editor.scrollHeight - editor.clientHeight)
        : 0;

    const previewEl = document.querySelector(".markdown-preview") as HTMLDivElement | null;
    if (previewEl) {
      const previewMaxScroll = previewEl.scrollHeight - previewEl.clientHeight;
      previewEl.scrollTop = scrollPercent * previewMaxScroll;
    }

    requestSyncFrame(() => {});
  }, [syncScroll]);

  // Listen for external scroll sync requests
  useEffect(() => {
    const observer = new MutationObserver(() => {
      // This is a no-op, just to make the effect depend on syncScroll
    });
    return () => observer.disconnect();
  }, [syncScroll]);

  // Track cursor position and selection
  const updateCursorInfo = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const text = textarea.value.substring(0, textarea.selectionStart);
    const lines = text.split("\n");
    const line = lines.length;
    const col = lines[lines.length - 1].length + 1;
    setCursorPosition({ line, col });
    setActiveLine(line);
    setSelectionLength(textarea.selectionEnd - textarea.selectionStart);
  }, [setCursorPosition, setSelectionLength]);

  const handleSelect = useCallback(() => {
    updateCursorInfo();
  }, [updateCursorInfo]);

  // Update active line on content change
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setActiveContent(e.target.value);
      // Recalculate cursor info
      requestAnimationFrame(() => {
        updateCursorInfo();
      });
    },
    [setActiveContent, updateCursorInfo]
  );

  // Handle paste events for image upload
  const handlePaste = useCallback(
    async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file && selectedFileId) {
            const store = useEditorStore.getState();
            const mdLink = await store.uploadAttachment(selectedFileId, file);
            if (mdLink) {
              onInsertLink(mdLink);
            }
          }
          break;
        }
      }
    },
    [selectedFileId, onInsertLink]
  );

  // Handle drop events for image upload
  const handleDrop = useCallback(
    async (e: React.DragEvent<HTMLTextAreaElement>) => {
      const files = e.dataTransfer?.files;
      if (!files || files.length === 0) return;

      for (const file of Array.from(files)) {
        if (file.type.startsWith("image/")) {
          e.preventDefault();
          if (selectedFileId) {
            const store = useEditorStore.getState();
            const mdLink = await store.uploadAttachment(selectedFileId, file);
            if (mdLink) {
              onInsertLink(mdLink);
            }
          }
          break;
        }
      }
    },
    [selectedFileId, onInsertLink]
  );

  // Handle key events
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      // Tab key inserts 2 spaces
      if (e.key === "Tab") {
        e.preventDefault();
        const textarea = textareaRef.current;
        if (!textarea) return;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const value = textarea.value;
        const newValue = value.substring(0, start) + "  " + value.substring(end);
        setActiveContent(newValue);
        // Set cursor position after state update
        requestAnimationFrame(() => {
          textarea.selectionStart = textarea.selectionEnd = start + 2;
          updateCursorInfo();
        });
      }

      // Ctrl+S to save
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        useEditorStore.getState().saveContent();
      }

      // Ctrl+B for bold
      if ((e.ctrlKey || e.metaKey) && e.key === "b") {
        e.preventDefault();
        const textarea = textareaRef.current;
        if (!textarea) return;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const value = textarea.value;
        const selectedText = value.substring(start, end) || "bold text";
        const newValue =
          value.substring(0, start) +
          `**${selectedText}**` +
          value.substring(end);
        setActiveContent(newValue);
        requestAnimationFrame(() => {
          textarea.selectionStart = start + 2;
          textarea.selectionEnd = start + 2 + selectedText.length;
          updateCursorInfo();
        });
      }

      // Ctrl+I for italic
      if ((e.ctrlKey || e.metaKey) && e.key === "i") {
        e.preventDefault();
        const textarea = textareaRef.current;
        if (!textarea) return;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const value = textarea.value;
        const selectedText = value.substring(start, end) || "italic text";
        const newValue =
          value.substring(0, start) +
          `*${selectedText}*` +
          value.substring(end);
        setActiveContent(newValue);
        requestAnimationFrame(() => {
          textarea.selectionStart = start + 1;
          textarea.selectionEnd = start + 1 + selectedText.length;
          updateCursorInfo();
        });
      }
    },
    [setActiveContent, updateCursorInfo]
  );

  // Lines count for line numbers
  const lines = activeContent.split("\n");
  const lineCount = lines.length;

  // Expose textarea ref for parent
  React.useEffect(() => {
    if (textareaRef.current) {
      (textareaRef.current as any).__isEditorTextarea = true;
    }
  }, []);

  return (
    <div className="relative flex h-full min-h-0 overflow-hidden">
      {/* Line numbers */}
      <div
        ref={lineNumbersRef}
        className="flex-shrink-0 w-14 bg-muted/50 border-r overflow-hidden text-right pr-3 pt-3 select-none text-sm font-mono"
        style={{ fontVariantNumeric: "tabular-nums", lineHeight: "1.5rem" }}
      >
        {Array.from({ length: lineCount }, (_, i) => (
          <div
            key={i}
            className={cn(
              "text-sm font-mono leading-6 transition-all duration-200",
              i + 1 === activeLine
                ? "text-emerald-500 font-semibold active-line-number"
                : "text-muted-foreground/60"
            )}
          >
            {i + 1}
          </div>
        ))}
      </div>

      {/* Editor */}
      <textarea
        ref={textareaRef}
        value={activeContent}
        onChange={handleChange}
        onSelect={handleSelect}
        onClick={handleSelect}
        onKeyUp={handleSelect}
        onScroll={handleScroll}
        onPaste={handlePaste}
        onDrop={handleDrop}
        onKeyDown={handleKeyDown}
        className={cn(
          "flex-1 min-h-0 resize-none bg-transparent p-3 pt-3 font-mono text-sm leading-6 focus:outline-none border-none",
          "placeholder:text-muted-foreground/50",
          !selectedFileId && "text-muted-foreground",
          "focus:border-l-2 focus:border-l-emerald-500/60",
          !wordWrap && "whitespace-pre overflow-x-auto"
        )}
        style={{
          backgroundImage: "repeating-linear-gradient(transparent, transparent 1.5rem, oklch(0.7 0 0 / 6%) 1.5rem, oklch(0.7 0 0 / 6%) 1.5rem)",
          backgroundSize: "100% 1.5rem",
          ...(wordWrap ? { overflowWrap: "break-word" } : {}),
        }}
        placeholder={
          selectedFileId
            ? "Start writing markdown..."
            : "Select a file to start editing..."
        }
        spellCheck={false}
        disabled={!selectedFileId || isLoading}
      />

      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-background/50 flex items-center justify-center">
          <Loader2Icon className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}
    </div>
  );
}
