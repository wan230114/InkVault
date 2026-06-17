"use client";

import React, { useRef, useEffect, useCallback } from "react";
import {
  MDXEditorMethods,
  MDXEditor,
  toolbarPlugin,
  headingsPlugin,
  listsPlugin,
  quotePlugin,
  thematicBreakPlugin,
  markdownShortcutPlugin,
  linkPlugin,
  imagePlugin,
  tablePlugin,
  codeBlockPlugin,
  codeMirrorPlugin,
  diffSourcePlugin,
  BoldItalicUnderlineToggles,
  StrikeThroughSupSubToggles,
  ListsToggle,
  BlockTypeSelect,
  CreateLink,
  InsertImage,
  InsertTable,
  InsertThematicBreak,
  InsertCodeBlock,
  DiffSourceToggleWrapper,
  UndoRedo,
  Separator,
} from "@mdxeditor/editor";
import "@mdxeditor/editor/style.css";
import { useEditorStore } from "@/store/editor-store";
import { toast } from "sonner";
import { resolveMarkdownImageSrc } from "@/lib/markdown-assets";
import { ExternalLinkIcon, FileTextIcon, XIcon } from "lucide-react";
import {
  isMarkdownFileLinkHref,
  resolveMarkdownFileLink,
  resolveMarkdownFileLinkWithFallback,
  type MarkdownFileLinkTarget,
} from "@/lib/markdown-links";

interface RichEditorProps {
  onContentChange: (md: string) => void;
  content: string;
  fileId: string | null;
}

interface LinkPopoverState {
  href: string;
  label: string;
  x: number;
  y: number;
  fileTarget: MarkdownFileLinkTarget | null;
  externalHref: string | null;
  isFileLink: boolean;
  isResolving: boolean;
}

function getElementFromEventTarget(target: EventTarget | null) {
  if (target instanceof Element) return target;
  if (target instanceof Node) return target.parentElement;
  return null;
}

function getExternalHref(href: string) {
  const trimmed = href.trim();
  if (/^(?:https?:|mailto:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("//")) return `${window.location.protocol}${trimmed}`;
  return null;
}

export default function RichEditor({
  onContentChange,
  content,
  fileId,
}: RichEditorProps) {
  const editorRef = useRef<MDXEditorMethods>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevFileIdRef = useRef<string | null>(null);
  const prevContentRef = useRef<string>(content);
  const [linkPopover, setLinkPopover] = React.useState<LinkPopoverState | null>(null);

  // Handle content changes from the editor
  const handleChange = useCallback(
    (md: string) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        onContentChange(md);
        prevContentRef.current = md;
      }, 300);
    },
    [onContentChange]
  );

  // Handle fileId changes (file switching) - set markdown content
  useEffect(() => {
    if (fileId !== prevFileIdRef.current) {
      setLinkPopover(null);
      prevFileIdRef.current = fileId;
      // Give the editor a moment to mount before setting content
      const timer = setTimeout(() => {
        if (editorRef.current) {
          editorRef.current.setMarkdown(content);
          prevContentRef.current = content;
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [fileId, content]);

  // Handle external content changes (e.g., undo/redo from history panel)
  useEffect(() => {
    if (
      content !== prevContentRef.current &&
      fileId === prevFileIdRef.current
    ) {
      if (editorRef.current) {
        editorRef.current.setMarkdown(content);
        prevContentRef.current = content;
      }
    }
  }, [content, fileId]);

  // Cleanup debounce timer
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Custom image upload handler for the rich editor
  const imageUploadHandler = useCallback(
    async (file: File): Promise<string> => {
      const store = useEditorStore.getState();
      const currentFileId = store.selectedFileId;
      if (!currentFileId) {
        toast.error("Please select a file first");
        throw new Error("No file selected");
      }
      const mdLink = await store.uploadAttachment(currentFileId, file);
      if (!mdLink) {
        toast.error("Failed to upload image");
        throw new Error("Upload failed");
      }
      // mdLink is something like ![image](/uploads/...)
      // Extract just the URL part for the image src
      const urlMatch = mdLink.match(/\]\(([^)]+)\)/);
      return urlMatch ? urlMatch[1] : mdLink;
    },
    []
  );

  const imagePreviewHandler = useCallback(
    async (imageSource: string): Promise<string> => {
      return resolveMarkdownImageSrc(imageSource, fileId);
    },
    [fileId]
  );

  const handleWheelCapture = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    if (e.deltaY === 0) return;
    setLinkPopover(null);

    const target = e.target instanceof Element ? e.target : null;
    if (
      target?.closest(
        ".mdxeditor-toolbar, .mdxeditor-popup-container, button, input, textarea, select, [role='button'], [role='listbox'], [role='menu']"
      )
    ) {
      return;
    }

    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const scroller =
      (target?.closest(".cm-scroller, .mdxeditor-root-contenteditable") as HTMLElement | null) ??
      wrapper.querySelector<HTMLElement>(".mdxeditor-source-editor .cm-scroller") ??
      wrapper.querySelector<HTMLElement>(".mdxeditor-root-contenteditable");

    if (!scroller) return;

    const maxScrollTop = scroller.scrollHeight - scroller.clientHeight;
    if (maxScrollTop <= 0) return;

    const previousTop = scroller.scrollTop;
    scroller.scrollTop = Math.max(0, Math.min(maxScrollTop, previousTop + e.deltaY));

    if (scroller.scrollTop !== previousTop) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

  const flushPendingChange = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const currentMarkdown = editorRef.current?.getMarkdown();
    if (currentMarkdown !== undefined && currentMarkdown !== prevContentRef.current) {
      onContentChange(currentMarkdown);
      prevContentRef.current = currentMarkdown;
    }
  }, [onContentChange]);

  const loadLatestFiles = useCallback(async () => {
    const res = await fetch("/api/files");
    if (!res.ok) return [];
    const latestFiles = await res.json();
    return Array.isArray(latestFiles) ? latestFiles : [];
  }, []);

  const handleLinkClickCapture = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.defaultPrevented || e.button !== 0 || e.shiftKey || e.altKey) {
        return;
      }

      const eventElement = getElementFromEventTarget(e.target);
      if (eventElement?.closest(".rich-editor-link-popover")) {
        return;
      }

      const target = eventElement?.closest<HTMLAnchorElement>("a[href]") ?? null;
      if (!target || target.closest(".mdxeditor-toolbar, .mdxeditor-popup-container")) {
        setLinkPopover(null);
        return;
      }

      const store = useEditorStore.getState();
      const href = target.getAttribute("href") ?? "";
      const linkTarget = resolveMarkdownFileLink(href, store.selectedFileId ?? fileId, store.files);
      const isFileLink = isMarkdownFileLinkHref(href);
      const externalHref = isFileLink ? null : getExternalHref(href);

      if (e.metaKey || e.ctrlKey) {
        if (linkTarget) {
          e.preventDefault();
          e.stopPropagation();
          flushPendingChange();
          void store.selectFile(linkTarget.fileId);
        } else if (externalHref) {
          e.preventDefault();
          e.stopPropagation();
          window.open(externalHref, "_blank", "noopener,noreferrer");
        } else if (isFileLink) {
          e.preventDefault();
          e.stopPropagation();
          void resolveMarkdownFileLinkWithFallback(href, store.selectedFileId ?? fileId, store.files, loadLatestFiles).then((freshTarget) => {
            if (freshTarget) {
              flushPendingChange();
              void useEditorStore.getState().selectFile(freshTarget.fileId);
            } else {
              toast.error("未找到对应文件");
            }
          });
        }
        return;
      }

      e.preventDefault();
      const wrapperRect = wrapperRef.current?.getBoundingClientRect();
      const anchorRect = target.getBoundingClientRect();
      const popoverWidth = Math.min(280, Math.max(180, (wrapperRect?.width ?? 320) - 16));
      const x = wrapperRect
        ? Math.max(8, Math.min(anchorRect.left - wrapperRect.left + anchorRect.width / 2 - popoverWidth / 2, wrapperRect.width - popoverWidth - 8))
        : 8;
      const y = wrapperRect ? anchorRect.bottom - wrapperRect.top + 8 : 8;

      setLinkPopover({
        href,
        label: target.textContent?.trim() || href,
        x,
        y,
        fileTarget: linkTarget,
        externalHref,
        isFileLink,
        isResolving: isFileLink && !linkTarget,
      });

      if (isFileLink && !linkTarget) {
        void resolveMarkdownFileLinkWithFallback(href, store.selectedFileId ?? fileId, store.files, loadLatestFiles).then((freshTarget) => {
          setLinkPopover((current) => {
            if (!current || current.href !== href) return current;
            return {
              ...current,
              fileTarget: freshTarget,
              isResolving: false,
            };
          });
        });
      }
    },
    [fileId, flushPendingChange, loadLatestFiles]
  );

  useEffect(() => {
    if (!linkPopover) return;

    const handlePointerDown = (event: PointerEvent) => {
      const eventElement = getElementFromEventTarget(event.target);
      if (eventElement && wrapperRef.current?.contains(eventElement)) {
        return;
      }
      setLinkPopover(null);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [linkPopover]);

  const openLinkPopoverTarget = useCallback(() => {
    if (!linkPopover) return;

    if (linkPopover.fileTarget) {
      flushPendingChange();
      const targetId = linkPopover.fileTarget.fileId;
      setLinkPopover(null);
      void useEditorStore.getState().selectFile(targetId);
      return;
    }

    if (linkPopover.externalHref) {
      window.open(linkPopover.externalHref, "_blank", "noopener,noreferrer");
      setLinkPopover(null);
      return;
    }

    if (!linkPopover.isResolving) {
      toast.error("未找到对应文件");
    }
  }, [flushPendingChange, linkPopover]);

  return (
    <div
      ref={wrapperRef}
      className="rich-editor-wrapper relative h-full w-full flex flex-col overflow-hidden"
      onClickCapture={handleLinkClickCapture}
      onWheelCapture={handleWheelCapture}
    >
      {linkPopover && (
        <div
          className="rich-editor-link-popover absolute z-50 max-w-[min(280px,calc(100%-16px))] rounded-md border border-border bg-popover p-2 text-popover-foreground shadow-lg"
          style={{ left: linkPopover.x, top: linkPopover.y }}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start gap-2">
            <div className="mt-1 text-emerald-600 dark:text-emerald-400">
              {linkPopover.fileTarget || linkPopover.isFileLink ? (
                <FileTextIcon className="h-4 w-4" />
              ) : (
                <ExternalLinkIcon className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-medium">{linkPopover.label}</div>
              <div className="truncate text-[11px] text-muted-foreground">{linkPopover.href}</div>
              <button
                type="button"
                className="mt-2 inline-flex h-7 items-center gap-1 rounded-md bg-emerald-600 px-2 text-xs font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
                disabled={linkPopover.isResolving || (!linkPopover.fileTarget && !linkPopover.externalHref)}
                onClick={openLinkPopoverTarget}
              >
                {linkPopover.fileTarget || linkPopover.isFileLink ? (
                  <FileTextIcon className="h-3.5 w-3.5" />
                ) : (
                  <ExternalLinkIcon className="h-3.5 w-3.5" />
                )}
                {linkPopover.isResolving ? "查找中" : linkPopover.fileTarget ? "打开文件" : linkPopover.externalHref ? "打开链接" : "未找到文件"}
              </button>
            </div>
            <button
              type="button"
              className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Close link menu"
              onClick={() => setLinkPopover(null)}
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
      <MDXEditor
        ref={editorRef}
        className="rich-editor-content h-full w-full"
        contentEditableClassName="prose prose-sm dark:prose-invert max-w-none"
        onChange={handleChange}
        markdown={content}
        plugins={[
          toolbarPlugin({
            toolbarContents: () => (
              <div className="rich-editor-toolbar-row">
                <DiffSourceToggleWrapper options={["rich-text", "source"]}>
                  <UndoRedo />
                  <Separator />
                  <BlockTypeSelect />
                  <BoldItalicUnderlineToggles />
                  <StrikeThroughSupSubToggles />
                  <Separator />
                  <ListsToggle />
                  <CreateLink />
                  <InsertImage />
                  <InsertTable />
                  <InsertThematicBreak />
                  <InsertCodeBlock />
                </DiffSourceToggleWrapper>
              </div>
            ),
          }),
          headingsPlugin(),
          listsPlugin(),
          quotePlugin(),
          thematicBreakPlugin(),
          markdownShortcutPlugin(),
          linkPlugin(),
          imagePlugin({
            imageUploadHandler,
            imagePreviewHandler,
          }),
          tablePlugin(),
          codeBlockPlugin(),
          codeMirrorPlugin({
            codeBlockLanguages: {
              "": "Plain text",
              bash: "Bash",
              css: "CSS",
              html: "HTML",
              javascript: "JavaScript",
              json: "JSON",
              markdown: "Markdown",
              mermaid: "Mermaid",
              python: "Python",
              sql: "SQL",
              tsx: "TSX",
              typescript: "TypeScript",
              yaml: "YAML",
            },
          }),
          diffSourcePlugin({
            viewMode: "rich-text",
            diffMarkdown: content,
          }),
        ]}
      />
    </div>
  );
}
