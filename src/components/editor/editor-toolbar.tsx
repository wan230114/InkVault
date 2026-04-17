"use client";

import React, { useCallback, useRef, useState } from "react";
import { useEditorStore, type ViewMode } from "@/store/editor-store";
import { cn } from "@/lib/utils";
import {
  SaveIcon,
  EyeIcon,
  Columns2Icon,
  FileTextIcon,
  BoldIcon,
  ItalicIcon,
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  CodeIcon,
  LinkIcon,
  ImageIcon,
  ListIcon,
  ListOrderedIcon,
  CheckSquareIcon,
  QuoteIcon,
  MinusIcon,
  PanelLeftCloseIcon,
  PanelLeftIcon,
  DownloadIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface EditorToolbarProps {
  onInsertAtCursor: (text: string) => void;
  onRequestImageUpload: () => void;
  onExport?: () => void;
}

interface ToolbarButtonProps {
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  onClick: () => void;
  active?: boolean;
}

function ToolbarButton({ icon, label, shortcut, onClick, active }: ToolbarButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "h-8 w-8",
            active && "bg-accent text-accent-foreground"
          )}
          onClick={onClick}
        >
          {icon}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="text-xs">
        <span>{label}</span>
        {shortcut && (
          <kbd className="ml-2 text-[10px] font-mono bg-muted px-1 py-0.5 rounded">
            {shortcut}
          </kbd>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

export default function EditorToolbar({
  onInsertAtCursor,
  onRequestImageUpload,
  onExport,
}: EditorToolbarProps) {
  const {
    selectedFileId,
    files,
    isDirty,
    saveContent,
    viewMode,
    setViewMode,
    sidebarOpen,
    setSidebarOpen,
  } = useEditorStore();

  const selectedFile = files.find((f) => f.id === selectedFileId);

  const insert = useCallback(
    (text: string, cursorOffset?: number) => {
      onInsertAtCursor(text, cursorOffset);
    },
    [onInsertAtCursor]
  );

  const handleSave = useCallback(async () => {
    await saveContent();
  }, [saveContent]);

  const toolButtons: ToolbarButtonProps[] = [
    {
      icon: <BoldIcon className="h-4 w-4" />,
      label: "Bold",
      shortcut: "Ctrl+B",
      onClick: () => insert("**bold**", 2),
    },
    {
      icon: <ItalicIcon className="h-4 w-4" />,
      label: "Italic",
      shortcut: "Ctrl+I",
      onClick: () => insert("*italic*", 1),
    },
    {
      icon: <CodeIcon className="h-4 w-4" />,
      label: "Code",
      onClick: () => insert("`code`", 1),
    },
    {
      icon: <LinkIcon className="h-4 w-4" />,
      label: "Link",
      onClick: () => insert("[link text](url)", 1),
    },
    {
      icon: <ImageIcon className="h-4 w-4" />,
      label: "Image",
      onClick: onRequestImageUpload,
    },
    {
      icon: <Heading1Icon className="h-4 w-4" />,
      label: "Heading 1",
      onClick: () => insert("# Heading 1\n", 2),
    },
    {
      icon: <Heading2Icon className="h-4 w-4" />,
      label: "Heading 2",
      onClick: () => insert("## Heading 2\n", 3),
    },
    {
      icon: <Heading3Icon className="h-4 w-4" />,
      label: "Heading 3",
      onClick: () => insert("### Heading 3\n", 4),
    },
    {
      icon: <ListIcon className="h-4 w-4" />,
      label: "Unordered List",
      onClick: () => insert("- Item\n- Item\n", 2),
    },
    {
      icon: <ListOrderedIcon className="h-4 w-4" />,
      label: "Ordered List",
      onClick: () => insert("1. Item\n2. Item\n", 2),
    },
    {
      icon: <CheckSquareIcon className="h-4 w-4" />,
      label: "Task List",
      onClick: () => insert("- [ ] Task\n- [ ] Task\n", 6),
    },
    {
      icon: <QuoteIcon className="h-4 w-4" />,
      label: "Blockquote",
      onClick: () => insert("> Quote\n", 2),
    },
    {
      icon: <MinusIcon className="h-4 w-4" />,
      label: "Horizontal Rule",
      onClick: () => insert("\n---\n"),
    },
  ];

  return (
    <div className="flex items-center gap-1 px-2 py-1.5 border-b bg-background/80 backdrop-blur-sm">
      {/* Sidebar toggle */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? (
              <PanelLeftCloseIcon className="h-4 w-4" />
            ) : (
              <PanelLeftIcon className="h-4 w-4" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">
          Toggle Sidebar
        </TooltipContent>
      </Tooltip>

      <Separator orientation="vertical" className="h-5" />

      {/* File name */}
      <div className="flex items-center gap-2 min-w-0 flex-shrink-0">
        <FileTextIcon className="h-4 w-4 text-emerald-500 shrink-0" />
        <span className="text-sm font-medium truncate max-w-48">
          {selectedFile ? selectedFile.name : "No file selected"}
        </span>
        {isDirty && (
          <span className="h-2 w-2 rounded-full bg-amber-400 shrink-0" title="Unsaved changes" />
        )}
      </div>

      <Separator orientation="vertical" className="h-5" />

      {/* Save */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={handleSave}
            disabled={!isDirty || !selectedFileId}
          >
            <SaveIcon className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">
          <span>Save</span>
          <kbd className="ml-2 text-[10px] font-mono bg-muted px-1 py-0.5 rounded">
            Ctrl+S
          </kbd>
        </TooltipContent>
      </Tooltip>

      <Separator orientation="vertical" className="h-5" />

      {/* Formatting tools */}
      <div className="flex items-center gap-0.5 flex-wrap">
        {toolButtons.map((btn) => (
          <ToolbarButton key={btn.label} {...btn} />
        ))}
      </div>

      <Separator orientation="vertical" className="h-5" />

      {/* Export */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={onExport}
            disabled={!selectedFileId}
          >
            <DownloadIcon className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">
          Export as .md
        </TooltipContent>
      </Tooltip>

      <Separator orientation="vertical" className="h-5" />

      {/* View mode toggle */}
      <div className="flex items-center gap-0.5 bg-muted rounded-md p-0.5">
        {([
          { mode: "editor" as ViewMode, icon: <FileTextIcon className="h-3.5 w-3.5" />, label: "Editor" },
          { mode: "split" as ViewMode, icon: <Columns2Icon className="h-3.5 w-3.5" />, label: "Split" },
          { mode: "preview" as ViewMode, icon: <EyeIcon className="h-3.5 w-3.5" />, label: "Preview" },
        ]).map(({ mode, icon, label }) => (
          <Tooltip key={mode}>
            <TooltipTrigger asChild>
              <Button
                variant={viewMode === mode ? "secondary" : "ghost"}
                size="icon"
                className="h-6 w-6"
                onClick={() => setViewMode(mode)}
              >
                {icon}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              {label}
              <kbd className="ml-2 text-[10px] font-mono bg-muted px-1 py-0.5 rounded">
                Ctrl+P
              </kbd>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}
