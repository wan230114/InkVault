"use client";

import React, { useCallback, useRef, useState } from "react";
import { useEditorStore, type ViewMode } from "@/store/editor-store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  SaveIcon,
  Undo2Icon,
  Redo2Icon,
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
  UploadIcon,
  StrikethroughIcon,
  HelpCircleIcon,
  Link2Icon,
  UnlinkIcon,
  ListIcon as TocIcon,
  SearchIcon,
  BarChart3Icon,
  CommandIcon,
  Maximize2Icon,
  SparklesIcon,
  FileSearchIcon,
  HistoryIcon,
  ListTreeIcon,
  WrapTextIcon,
  MapIcon,
  Wand2Icon,
  Table2Icon,
  ClockIcon,
  MoreHorizontalIcon,
  PrinterIcon,
  AlignCenterIcon,
} from "lucide-react";
import EmojiPicker from "@/components/editor/emoji-picker";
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuShortcut,
} from "@/components/ui/dropdown-menu";

interface EditorToolbarProps {
  onInsertAtCursor: (text: string) => void;
  onRequestImageUpload: () => void;
  onExport?: () => void;
  onOpenShortcuts?: () => void;
  onOpenCommandPalette?: () => void;
  onToggleFindReplace?: () => void;
  onOpenStats?: () => void;
  onToggleZenMode?: () => void;
  onOpenSnippets?: () => void;
  onOpenSearch?: () => void;
  onVersionHistory?: () => void;
  onGenerateTOC?: () => void;
  onInsertEmoji: (emoji: string) => void;
  onToggleWordWrap?: () => void;
  onToggleMinimap?: () => void;
  onOpenAIAssistant?: () => void;
  onOpenTableWizard?: () => void;
  onOpenTableEdit?: () => void;
  onToggleHistory?: () => void;
  onToggleTypewriterMode?: () => void;
  onPrintPreview?: () => void;
}

interface ToolbarButtonProps {
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}

function ToolbarButton({ icon, label, shortcut, onClick, active, disabled }: ToolbarButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          disabled={disabled}
          className={cn(
            "h-7 w-7 toolbar-btn hover:bg-accent/80 hover:scale-105 active:scale-95 transition-all duration-150",
            active && "bg-accent text-accent-foreground",
            disabled && "opacity-40 pointer-events-none"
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
  onOpenShortcuts,
  onOpenCommandPalette,
  onToggleFindReplace,
  onOpenStats,
  onToggleZenMode,
  onOpenSnippets,
  onOpenSearch,
  onVersionHistory,
  onGenerateTOC,
  onInsertEmoji,
  onToggleWordWrap,
  onToggleMinimap,
  onOpenAIAssistant,
  onOpenTableWizard,
  onOpenTableEdit,
  onToggleHistory,
  onToggleTypewriterMode,
  onPrintPreview,
}: EditorToolbarProps) {
  const {
    selectedFileId,
    files,
    isDirty,
    saveContent,
    fileHistory,
    historyIndex,
    viewMode,
    setViewMode,
    sidebarOpen,
    setSidebarOpen,
    createFile,
    setActiveContent,
    syncScroll,
    setSyncScroll,
    tocVisible,
    setTocVisible,
    zenMode,
    wordWrap,
    minimapVisible,
    aiAssistantOpen,
    typewriterMode,
  } = useEditorStore();

  const importInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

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

  // Import markdown file
  const handleImport = useCallback(async () => {
    importInputRef.current?.click();
  }, []);

  const handleImportChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const fileInput = e.target.files;
      if (!fileInput || fileInput.length === 0) return;

      setImporting(true);
      try {
        for (const file of Array.from(fileInput)) {
          const text = await file.text();
          const fileName = file.name.replace(/\.(md|markdown|txt)$/, "") + ".md";
          const newFile = await createFile(fileName);
          if (newFile) {
            setActiveContent(text);
            toast.success(`Imported "${file.name}"`);
          } else {
            toast.error(`Failed to import "${file.name}"`);
          }
        }
      } catch {
        toast.error("Failed to read file");
      } finally {
        setImporting(false);
        if (importInputRef.current) {
          importInputRef.current.value = "";
        }
      }
    },
    [createFile, setActiveContent]
  );

  // Group 1: Text formatting
  const textFormattingButtons: ToolbarButtonProps[] = [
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
      icon: <StrikethroughIcon className="h-4 w-4" />,
      label: "Strikethrough",
      onClick: () => insert("~~text~~", 2),
    },
  ];

  // Group 2: Headings
  const headingButtons: ToolbarButtonProps[] = [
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
  ];

  // Group 3: Insert
  const insertButtons: ToolbarButtonProps[] = [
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
    {
      icon: <Table2Icon className="h-4 w-4" />,
      label: "Insert Table",
      onClick: () => onOpenTableWizard?.(),
    },
  ];

  // Whether to show TOC toggle (only in preview/split mode)
  const showTocToggle = viewMode === "preview" || viewMode === "split";

  return (
    <div className="flex items-center gap-1 px-2 py-1 border-b border-border/60 bg-background/90 backdrop-blur-sm overflow-x-auto scrollbar-none" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
      {/* Sidebar toggle - hidden on mobile (uses hamburger) */}
      <div className="hidden md:block">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 hover:bg-accent/80 hover:scale-105 active:scale-95 transition-all duration-150"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              {sidebarOpen ? (
                <PanelLeftCloseIcon className="h-3.5 w-3.5" />
              ) : (
                <PanelLeftIcon className="h-3.5 w-3.5" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">
            Toggle Sidebar
          </TooltipContent>
        </Tooltip>
      </div>

      <Separator orientation="vertical" className="h-4 mx-1 hidden md:block" />

      {/* File name */}
      <div className="flex items-center gap-1.5 min-w-0 flex-shrink-0">
        <FileTextIcon className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
        <span className="text-[13px] font-medium truncate max-w-40">
          {selectedFile ? selectedFile.name : "No file selected"}
        </span>
        {isDirty && (
          <span className="h-2 w-2 rounded-full bg-amber-400 shrink-0" title="Unsaved changes" />
        )}
      </div>

      <Separator orientation="vertical" className="h-4 mx-1" />

      {/* Save + Undo/Redo */}
      <ToolbarButton
        icon={<SaveIcon className="h-3.5 w-3.5" />}
        label="Save"
        shortcut="Ctrl+S"
        onClick={handleSave}
      />
      <ToolbarButton
        icon={<Undo2Icon className="h-3.5 w-3.5" />}
        label="Undo"
        shortcut="Ctrl+Z"
        disabled={!selectedFileId || fileHistory.length === 0 || historyIndex <= 0}
        onClick={() => {
          const store = useEditorStore.getState();
          if (store.selectedFileId && store.fileHistory.length > 0 && store.historyIndex > 0) {
            store.undoHistory();
          }
        }}
      />
      <ToolbarButton
        icon={<Redo2Icon className="h-3.5 w-3.5" />}
        label="Redo"
        shortcut="Ctrl+Shift+Z"
        disabled={!selectedFileId || fileHistory.length === 0 || historyIndex >= fileHistory.length - 1}
        onClick={() => {
          const store = useEditorStore.getState();
          if (store.selectedFileId && store.fileHistory.length > 0 && store.historyIndex < store.fileHistory.length - 1) {
            store.redoHistory();
          }
        }}
      />

      <Separator orientation="vertical" className="h-4 mx-0.5" />

      {/* Group 1: Text formatting */}
      <div className="flex items-center gap-0.5">
        {textFormattingButtons.map((btn) => (
          <ToolbarButton key={btn.label} {...btn} />
        ))}
        <EmojiPicker onInsertEmoji={onInsertEmoji} />
      </div>

      <Separator orientation="vertical" className="h-4 mx-0.5" />

      {/* Group 2: Headings - hidden on very small screens */}
      <div className="hidden md:flex items-center gap-0.5">
        {headingButtons.map((btn) => (
          <ToolbarButton key={btn.label} {...btn} />
        ))}
      </div>

      <Separator orientation="vertical" className="h-4 mx-0.5 hidden md:block" />

      {/* Group 3: Insert - hidden on very small screens */}
      <div className="hidden lg:flex items-center gap-0.5">
        {insertButtons.map((btn) => (
          <ToolbarButton key={btn.label} {...btn} />
        ))}
      </div>

      <div className="flex-1 min-w-2" />

      <Separator orientation="vertical" className="h-4 mx-0.5" />

      {/* View mode toggle - responsive with text labels */}
      <div className="flex items-center gap-0.5 bg-muted/70 rounded-md p-0.5">
        {([
          { mode: "editor" as ViewMode, icon: <FileTextIcon className="h-3.5 w-3.5" />, label: "编辑" },
          { mode: "split" as ViewMode, icon: <Columns2Icon className="h-3.5 w-3.5" />, label: "分屏" },
          { mode: "preview" as ViewMode, icon: <EyeIcon className="h-3.5 w-3.5" />, label: "预览" },
        ]).map(({ mode, icon, label }) => (
          <Tooltip key={mode}>
            <TooltipTrigger asChild>
              <Button
                variant={viewMode === mode ? "secondary" : "ghost"}
                size="sm"
                className={cn(
                  "h-6 gap-1 px-2 text-[11px] font-medium transition-all duration-150",
                  viewMode === mode && "bg-background shadow-sm text-foreground"
                )}
                onClick={() => setViewMode(mode)}
              >
                {icon}
                <span className="hidden sm:inline">{label}</span>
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

      <Separator orientation="vertical" className="h-4 mx-0.5 hidden sm:block" />

      {/* More Tools Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:bg-accent hover:text-foreground transition-all duration-150"
          >
            <MoreHorizontalIcon className="h-3.5 w-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>Tools</DropdownMenuLabel>

          {/* Import */}
          <DropdownMenuItem onClick={handleImport} disabled={importing}>
            <UploadIcon className="mr-2 h-4 w-4" />
            Import .md File
          </DropdownMenuItem>

          {/* Export */}
          <DropdownMenuItem onClick={onExport} disabled={!selectedFileId}>
            <DownloadIcon className="mr-2 h-4 w-4" />
            Export
            <DropdownMenuShortcut>Ctrl+Shift+E</DropdownMenuShortcut>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          {/* Sync scroll */}
          <DropdownMenuItem onClick={() => setSyncScroll(!syncScroll)}>
            {syncScroll ? (
              <Link2Icon className="mr-2 h-4 w-4" />
            ) : (
              <UnlinkIcon className="mr-2 h-4 w-4 text-muted-foreground" />
            )}
            {syncScroll ? "Sync Scroll: On" : "Sync Scroll: Off"}
          </DropdownMenuItem>

          {/* TOC toggle */}
          {showTocToggle && (
            <DropdownMenuItem onClick={() => setTocVisible(!tocVisible)}>
              <TocIcon className="mr-2 h-4 w-4" />
              {tocVisible ? "Hide TOC" : "Show TOC"}
            </DropdownMenuItem>
          )}

          {/* Word wrap */}
          <DropdownMenuItem onClick={onToggleWordWrap}>
            <WrapTextIcon className="mr-2 h-4 w-4" />
            {wordWrap ? "Word Wrap: On" : "Word Wrap: Off"}
            <DropdownMenuShortcut>Alt+Z</DropdownMenuShortcut>
          </DropdownMenuItem>

          {/* Minimap */}
          <DropdownMenuItem onClick={onToggleMinimap}>
            <MapIcon className="mr-2 h-4 w-4" />
            {minimapVisible ? "Hide Minimap" : "Show Minimap"}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          {/* Find & Replace */}
          <DropdownMenuItem onClick={onToggleFindReplace}>
            <SearchIcon className="mr-2 h-4 w-4" />
            Find &amp; Replace
            <DropdownMenuShortcut>Ctrl+F</DropdownMenuShortcut>
          </DropdownMenuItem>

          {/* Search in files */}
          <DropdownMenuItem onClick={onOpenSearch}>
            <FileSearchIcon className="mr-2 h-4 w-4" />
            Search in Files
            <DropdownMenuShortcut>Ctrl+Shift+F</DropdownMenuShortcut>
          </DropdownMenuItem>

          {/* Version History */}
          {onVersionHistory && (
            <DropdownMenuItem onClick={onVersionHistory}>
              <HistoryIcon className="mr-2 h-4 w-4" />
              Version History
              <DropdownMenuShortcut>Ctrl+Shift+H</DropdownMenuShortcut>
            </DropdownMenuItem>
          )}

          {/* File History */}
          {onToggleHistory && (
            <DropdownMenuItem onClick={onToggleHistory}>
              <ClockIcon className="mr-2 h-4 w-4" />
              File History
            </DropdownMenuItem>
          )}

          {/* Generate TOC */}
          {onGenerateTOC && (
            <DropdownMenuItem onClick={onGenerateTOC}>
              <ListTreeIcon className="mr-2 h-4 w-4" />
              Generate TOC
              <DropdownMenuShortcut>Ctrl+Shift+T</DropdownMenuShortcut>
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          {/* Snippets */}
          <DropdownMenuItem onClick={onOpenSnippets}>
            <SparklesIcon className="mr-2 h-4 w-4" />
            Snippets
            <DropdownMenuShortcut>Ctrl+Shift+S</DropdownMenuShortcut>
          </DropdownMenuItem>

          {/* AI Assistant */}
          <DropdownMenuItem onClick={onOpenAIAssistant}>
            <Wand2Icon className={cn("mr-2 h-4 w-4", aiAssistantOpen && "text-violet-500")} />
            AI Assistant
            <DropdownMenuShortcut>Ctrl+Shift+A</DropdownMenuShortcut>
          </DropdownMenuItem>

          {/* Zen Mode */}
          <DropdownMenuItem onClick={onToggleZenMode}>
            <Maximize2Icon className={cn("mr-2 h-4 w-4", zenMode && "text-emerald-500")} />
            {zenMode ? "Exit Zen Mode" : "Zen Mode"}
            <DropdownMenuShortcut>Ctrl+Shift+Z</DropdownMenuShortcut>
          </DropdownMenuItem>

          {/* Typewriter Mode */}
          {onToggleTypewriterMode && (
            <DropdownMenuItem onClick={onToggleTypewriterMode}>
              <AlignCenterIcon className={cn("mr-2 h-4 w-4", typewriterMode && "text-emerald-500")} />
              {typewriterMode ? "Exit Typewriter Mode" : "Typewriter Mode"}
              <DropdownMenuShortcut>Ctrl+Shift+M</DropdownMenuShortcut>
            </DropdownMenuItem>
          )}

          {/* Print Preview */}
          {onPrintPreview && (
            <DropdownMenuItem onClick={onPrintPreview}>
              <PrinterIcon className="mr-2 h-4 w-4" />
              Print Preview
              <DropdownMenuShortcut>Ctrl+Shift+P</DropdownMenuShortcut>
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          {/* Command Palette */}
          <DropdownMenuItem onClick={onOpenCommandPalette}>
            <CommandIcon className="mr-2 h-4 w-4" />
            Command Palette
            <DropdownMenuShortcut>Ctrl+K</DropdownMenuShortcut>
          </DropdownMenuItem>

          {/* Stats */}
          <DropdownMenuItem onClick={onOpenStats}>
            <BarChart3Icon className="mr-2 h-4 w-4" />
            Writing Statistics
          </DropdownMenuItem>

          {/* Shortcuts help */}
          <DropdownMenuItem onClick={onOpenShortcuts}>
            <HelpCircleIcon className="mr-2 h-4 w-4" />
            Keyboard Shortcuts
            <DropdownMenuShortcut>Ctrl+/</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Hidden file input for import */}
      <input
        ref={importInputRef}
        type="file"
        accept=".md,.markdown,.txt"
        multiple
        className="hidden"
        onChange={handleImportChange}
      />
    </div>
  );
}
