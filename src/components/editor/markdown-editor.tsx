"use client";

import React, { useCallback, useRef, useEffect, useState } from "react";
import { useEditorStore } from "@/store/editor-store";
import { cn } from "@/lib/utils";
import { Loader2Icon, BoldIcon, ItalicIcon, CodeIcon, Link2Icon, HeadingIcon, ListIcon, FileTextIcon } from "lucide-react";
import { isSyncing, syncScrollTo } from "@/lib/scroll-sync";

interface MarkdownEditorProps {
  onInsertLink: (link: string) => void;
  editorScrollRef?: React.MutableRefObject<HTMLTextAreaElement | null>;
  previewScrollRef?: React.MutableRefObject<HTMLDivElement | null>;
}

export default function MarkdownEditor({
  onInsertLink,
  editorScrollRef,
  previewScrollRef,
}: MarkdownEditorProps) {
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
  const [floatingPos, setFloatingPos] = useState<{ x: number; y: number } | null>(null);
  const editorWrapperRef = useRef<HTMLDivElement>(null);

  const setTextareaRef = useCallback(
    (node: HTMLTextAreaElement | null) => {
      textareaRef.current = node;
      if (editorScrollRef) {
        editorScrollRef.current = node;
      }
    },
    [editorScrollRef]
  );

  // Sync scroll between editor and line numbers + preview
  const handleScroll = useCallback(() => {
    // Always sync line numbers regardless of sync lock
    if (textareaRef.current && lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
    }

    // Guard: ignore scroll events caused by the preview syncing back to us
    if (isSyncing()) return;

    if (!syncScroll) return;

    const editor = textareaRef.current;
    if (!editor) return;

    const previewEl = previewScrollRef?.current;
    if (previewEl) {
      syncScrollTo(editor, previewEl);
    }
  }, [previewScrollRef, syncScroll]);

  const handleWheel = useCallback((e: React.WheelEvent<HTMLTextAreaElement>) => {
    const textarea = textareaRef.current;
    if (!textarea || e.deltaY === 0) return;

    const canScroll =
      textarea.scrollHeight > textarea.clientHeight ||
      textarea.scrollWidth > textarea.clientWidth;
    if (!canScroll) return;

    const previousTop = textarea.scrollTop;
    const previousLeft = textarea.scrollLeft;
    textarea.scrollTop += e.deltaY;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      textarea.scrollLeft += e.deltaX;
    }

    if (textarea.scrollTop !== previousTop || textarea.scrollLeft !== previousLeft) {
      e.preventDefault();
      handleScroll();
    }
  }, [handleScroll]);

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
    // Calculate floating toolbar position when text is selected
    requestAnimationFrame(() => {
      const textarea = textareaRef.current;
      const wrapper = editorWrapperRef.current;
      if (!textarea || !wrapper) {
        setFloatingPos(null);
        return;
      }
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      if (start === end || end - start < 1) {
        setFloatingPos(null);
        return;
      }
      // Estimate position using character offset and monospace font metrics
      const text = textarea.value;
      const textBeforeSelection = text.substring(0, end);
      const lines = textBeforeSelection.split("\n");
      const currentLineIndex = lines.length - 1;
      const colInLine = lines[currentLineIndex].length;

      const computedStyle = window.getComputedStyle(textarea);
      const lineHeight = parseFloat(computedStyle.lineHeight) || 24;
      const fontSize = parseFloat(computedStyle.fontSize) || 14;
      const paddingTop = parseFloat(computedStyle.paddingTop) || 12;
      const paddingLeft = parseFloat(computedStyle.paddingLeft) || 12;

      const scrollTop = textarea.scrollTop;
      const scrollLeft = textarea.scrollLeft;

      // Approximate monospace character width
      const charWidth = fontSize * 0.6;
      const estimatedX = paddingLeft + colInLine * charWidth - scrollLeft;
      const estimatedY = paddingTop + currentLineIndex * lineHeight - scrollTop;

      const toolbarWidth = 160;
      const toolbarHeight = 32;
      const x = Math.max(4, Math.min(estimatedX - toolbarWidth / 2, textarea.clientWidth - toolbarWidth - 4));
      const y = Math.max(4, estimatedY - toolbarHeight - 8);

      setFloatingPos({ x, y });
    });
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
          if (!file) continue;
          if (!selectedFileId) {
            const { toast } = await import("sonner");
            toast.error("Please select a file first before pasting an image");
            break;
          }
          try {
            const store = useEditorStore.getState();
            const mdLink = await store.uploadAttachment(selectedFileId, file);
            if (mdLink) {
              onInsertLink(mdLink);
            } else {
              const { toast } = await import("sonner");
              toast.error("Failed to upload image");
            }
          } catch (err) {
            console.error("Image paste failed:", err);
            const { toast } = await import("sonner");
            toast.error("Failed to upload image");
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

      let hasImage = false;
      for (const file of Array.from(files)) {
        if (file.type.startsWith("image/")) {
          hasImage = true;
          e.preventDefault();
          if (!selectedFileId) {
            const { toast } = await import("sonner");
            toast.error("Please select a file first before dropping an image");
            break;
          }
          try {
            const store = useEditorStore.getState();
            const mdLink = await store.uploadAttachment(selectedFileId, file);
            if (mdLink) {
              onInsertLink(mdLink);
            } else {
              const { toast } = await import("sonner");
              toast.error("Failed to upload image");
            }
          } catch (err) {
            console.error("Image drop failed:", err);
            const { toast } = await import("sonner");
            toast.error("Failed to upload image");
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

  // Format handler for floating toolbar
  const handleFormat = useCallback((type: "bold" | "italic" | "code" | "link") => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const value = textarea.value;
    const selectedText = value.substring(start, end);
    if (!selectedText) return;

    let prefix = "";
    let suffix = "";
    let cursorOffset = 0;

    switch (type) {
      case "bold":
        prefix = "**"; suffix = "**"; cursorOffset = 2; break;
      case "italic":
        prefix = "*"; suffix = "*"; cursorOffset = 1; break;
      case "code":
        prefix = "`"; suffix = "`"; cursorOffset = 1; break;
      case "link":
        prefix = "["; suffix = "](url)"; cursorOffset = 1; break;
    }

    const newValue = value.substring(0, start) + prefix + selectedText + suffix + value.substring(end);
    setActiveContent(newValue);
    requestAnimationFrame(() => {
      textarea.selectionStart = start + cursorOffset;
      textarea.selectionEnd = start + cursorOffset + selectedText.length;
      textarea.focus();
      updateCursorInfo();
    });
  }, [setActiveContent, updateCursorInfo]);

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
    <div ref={editorWrapperRef} className="relative flex h-full min-h-0 min-w-0 flex-1 w-full overflow-hidden">
      {/* Line numbers */}
      <div
        ref={lineNumbersRef}
        className="line-numbers-container flex-shrink-0 w-14 bg-muted/50 border-r overflow-hidden text-right pr-3 select-none font-mono transition-colors duration-200"
        style={{
          fontVariantNumeric: "tabular-nums",
          lineHeight: "24px",
          paddingTop: "12px",
          paddingBottom: "12px",
          fontSize: "14px",
          fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace",
          letterSpacing: "normal",
        }}
      >
        {Array.from({ length: lineCount }, (_, i) => (
          <div
            key={i}
            className={cn(
              "transition-all duration-200",
              i + 1 === activeLine
                ? "text-emerald-500 font-semibold active-line-number"
                : "text-muted-foreground/60"
            )}
            style={{ lineHeight: "24px", height: "24px" }}
          >
            {i + 1}
          </div>
        ))}
      </div>

      {/* Editor */}
      <textarea
        ref={setTextareaRef}
        value={activeContent}
        onChange={handleChange}
        onSelect={handleSelect}
        onClick={handleSelect}
        onKeyUp={handleSelect}
        onScroll={handleScroll}
        onPaste={handlePaste}
        onDrop={handleDrop}
        onKeyDown={handleKeyDown}
        onWheel={handleWheel}
        className={cn(
          "flex-1 min-w-0 min-h-0 h-full w-full resize-none bg-transparent font-mono focus:outline-none border-none overflow-y-auto",
          "placeholder:text-muted-foreground/50",
          !selectedFileId && "text-muted-foreground",
          "focus:border-l-2 focus:border-l-emerald-500/60",
          !wordWrap && "whitespace-pre overflow-x-auto"
        )}
        style={{
          padding: "12px",
          lineHeight: "24px",
          fontSize: "14px",
          fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace",
          letterSpacing: "normal",
          backgroundImage: "repeating-linear-gradient(transparent, transparent 24px, oklch(0.7 0 0 / 6%) 24px, oklch(0.7 0 0 / 6%) 24px)",
          backgroundSize: "100% 24px",
          ...(wordWrap ? { overflowWrap: "break-word" } : {}),
        }}
        placeholder={selectedFileId ? undefined : "Select a file to start editing..."}
        spellCheck={false}
        disabled={!selectedFileId || isLoading}
      />

      {/* Floating format toolbar */}
      {floatingPos && (
        <div
          className="floating-selection-toolbar absolute flex items-center gap-0.5 bg-popover border border-border rounded-lg shadow-lg px-1 py-0.5"
          style={{
            left: floatingPos.x,
            top: floatingPos.y,
            opacity: floatingPos ? 1 : 0,
            pointerEvents: floatingPos ? "auto" : "none",
            transition: "opacity 0.15s ease, transform 0.15s ease",
          }}
        >
          <button
            className="h-7 w-7 flex items-center justify-center rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors duration-100"
            onClick={() => handleFormat("bold")}
            title="Bold"
          >
            <BoldIcon className="h-3.5 w-3.5" />
          </button>
          <button
            className="h-7 w-7 flex items-center justify-center rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors duration-100"
            onClick={() => handleFormat("italic")}
            title="Italic"
          >
            <ItalicIcon className="h-3.5 w-3.5" />
          </button>
          <button
            className="h-7 w-7 flex items-center justify-center rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors duration-100"
            onClick={() => handleFormat("code")}
            title="Code"
          >
            <CodeIcon className="h-3.5 w-3.5" />
          </button>
          <button
            className="h-7 w-7 flex items-center justify-center rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors duration-100"
            onClick={() => handleFormat("link")}
            title="Link"
          >
            <Link2Icon className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-background/50 flex items-center justify-center">
          <Loader2Icon className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Empty state with formatting hints */}
      {selectedFileId && !isLoading && !activeContent.trim() && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="text-center text-muted-foreground/40 select-none">
            <FileTextIcon className="h-10 w-10 mx-auto mb-3" strokeWidth={1} />
            <p className="text-sm font-medium mb-4">Start writing markdown...</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] font-mono">
              <span className="text-muted-foreground/30"># Heading</span>
              <span className="text-muted-foreground/30">**bold** / *italic*</span>
              <span className="text-muted-foreground/30">- List item</span>
              <span className="text-muted-foreground/30">[link](url)</span>
              <span className="text-muted-foreground/30">{'>'} Blockquote</span>
              <span className="text-muted-foreground/30">`inline code`</span>
              <span className="text-muted-foreground/30">code block</span>
              <span className="text-muted-foreground/30">--- divider</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
