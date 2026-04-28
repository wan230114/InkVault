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
} from "@mdxeditor/editor";
import "@mdxeditor/editor/style.css";
import { useEditorStore } from "@/store/editor-store";
import { toast } from "sonner";

interface RichEditorProps {
  onContentChange: (md: string) => void;
  content: string;
  fileId: string | null;
}

export default function RichEditor({
  onContentChange,
  content,
  fileId,
}: RichEditorProps) {
  const editorRef = useRef<MDXEditorMethods>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevFileIdRef = useRef<string | null>(null);
  const prevContentRef = useRef<string>(content);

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

  return (
    <div className="rich-editor-wrapper h-full w-full flex flex-col overflow-hidden">
      <MDXEditor
        ref={editorRef}
        className="rich-editor-content h-full w-full"
        contentEditableClassName="prose prose-sm dark:prose-invert max-w-none"
        onChange={handleChange}
        markdown={content}
        plugins={[
          toolbarPlugin({
            toolbarContents: () => (
              <div className="flex items-center gap-0.5 flex-wrap">
                <UndoRedo />
                <div className="w-px h-5 bg-border mx-1" />
                <BlockTypeSelect />
                <BoldItalicUnderlineToggles />
                <StrikeThroughSupSubToggles />
                <div className="w-px h-5 bg-border mx-1" />
                <ListsToggle />
                <CreateLink />
                <InsertImage />
                <InsertTable />
                <InsertThematicBreak />
                <InsertCodeBlock />
                <div className="w-px h-5 bg-border mx-1" />
                <DiffSourceToggleWrapper />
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
          }),
          tablePlugin(),
          codeBlockPlugin(),
          diffSourcePlugin({
            viewMode: "rich-text",
            diffMarkdown: "",
          }),
        ]}
      />
    </div>
  );
}
