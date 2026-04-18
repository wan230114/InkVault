"use client";

import React, { useCallback, useEffect, useMemo } from "react";
import { useEditorStore } from "@/store/editor-store";
import { useTheme } from "next-themes";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import {
  FileTextIcon,
  FolderPlusIcon,
  FilePlusIcon,
  SunIcon,
  MoonIcon,
  PanelLeftIcon,
  DownloadIcon,
  EyeIcon,
  Columns2Icon,
  BoldIcon,
  ItalicIcon,
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  CodeIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  QuoteIcon,
  BarChart3Icon,
  Maximize2Icon,
  SparklesIcon,
  SearchIcon,
  HistoryIcon,
  ListTreeIcon,
  SmileIcon,
  WrapTextIcon,
  MapIcon,
  Wand2Icon,
  Table2Icon,
  ClockIcon,
  PrinterIcon,
  AlignCenterIcon,
} from "lucide-react";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenShortcuts: () => void;
  onOpenStats: () => void;
  onToggleFindReplace: () => void;
  onInsertAtCursor: (text: string) => void;
  onToggleZenMode: () => void;
  onOpenSnippets: () => void;
  onOpenSearch: () => void;
  onVersionHistory: () => void;
  onGenerateTOC: () => void;
  onExportDialog: () => void;
  onInsertEmoji: () => void;
  onToggleWordWrap: () => void;
  onToggleMinimap: () => void;
  onToggleHistory?: () => void;
}

export default function CommandPalette({
  open,
  onOpenChange,
  onOpenShortcuts,
  onOpenStats,
  onToggleFindReplace,
  onInsertAtCursor,
  onToggleZenMode,
  onOpenSnippets,
  onOpenSearch,
  onVersionHistory,
  onGenerateTOC,
  onExportDialog,
  onInsertEmoji,
  onToggleWordWrap,
  onToggleMinimap,
  onToggleHistory,
}: CommandPaletteProps) {
  const store = useEditorStore();
  const { theme, setTheme } = useTheme();

  const files = useEditorStore((s) => s.files);
  const folders = useEditorStore((s) => s.folders);
  const openFiles = useEditorStore((s) => s.openFiles);
  const selectedFileId = useEditorStore((s) => s.selectedFileId);
  const viewMode = useEditorStore((s) => s.viewMode);
  const sidebarOpen = useEditorStore((s) => s.sidebarOpen);
  const zenMode = useEditorStore((s) => s.zenMode);

  // Group files by folder
  const filesByFolder = useMemo(() => {
    const rootFiles = files.filter((f) => !f.folderId);
    const folderMap = new Map<string, typeof files>();
    files.forEach((f) => {
      if (f.folderId) {
        const existing = folderMap.get(f.folderId) || [];
        existing.push(f);
        folderMap.set(f.folderId, existing);
      }
    });
    return { rootFiles, folderMap };
  }, [files]);

  // Recent files (open files in reverse order = most recent first)
  const recentFiles = useMemo(() => {
    return [...openFiles].reverse().slice(0, 5).map((id) => files.find((f) => f.id === id)).filter(Boolean);
  }, [openFiles, files]);

  const runAction = useCallback(
    (action: () => void) => {
      onOpenChange(false);
      action();
    },
    [onOpenChange]
  );

  const handleSelectFile = useCallback(
    (fileId: string) => {
      runAction(() => store.selectFile(fileId));
    },
    [runAction, store]
  );

  const handleFormat = useCallback(
    (text: string, cursorOffset?: number) => {
      runAction(() => onInsertAtCursor(text, cursorOffset));
    },
    [runAction, onInsertAtCursor]
  );

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Command Palette"
      description="Search for files and commands"
      className="sm:max-w-[560px]"
    >
      <CommandInput placeholder="Type a command or search files..." />
      <CommandList className="max-h-[400px]">
        <CommandEmpty>No results found.</CommandEmpty>

        {/* Recent Files */}
        {recentFiles.length > 0 && (
          <CommandGroup heading="Recent Files">
            {recentFiles.map(
              (file) =>
                file && (
                  <CommandItem
                    key={file.id}
                    value={`recent-${file.name}`}
                    onSelect={() => handleSelectFile(file.id)}
                  >
                    <FileTextIcon className="mr-2 h-4 w-4 text-emerald-500" />
                    <span>{file.name}</span>
                    {selectedFileId === file.id && (
                      <span className="ml-2 text-xs text-emerald-500">current</span>
                    )}
                  </CommandItem>
                )
            )}
          </CommandGroup>
        )}

        {/* Actions */}
        <CommandGroup heading="Actions">
          <CommandItem
            value="new file"
            onSelect={() => runAction(() => store.createFile("untitled.md"))}
          >
            <FilePlusIcon className="mr-2 h-4 w-4" />
            <span>New File</span>
            <CommandShortcut>Ctrl+N</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="new folder"
            onSelect={() => runAction(() => store.createFolder("New Folder"))}
          >
            <FolderPlusIcon className="mr-2 h-4 w-4" />
            <span>New Folder</span>
            <CommandShortcut>Ctrl+Shift+N</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="toggle theme"
            onSelect={() => runAction(() => setTheme(theme === "dark" ? "light" : "dark"))}
          >
            {theme === "dark" ? (
              <SunIcon className="mr-2 h-4 w-4" />
            ) : (
              <MoonIcon className="mr-2 h-4 w-4" />
            )}
            <span>Toggle Theme</span>
          </CommandItem>
          <CommandItem
            value="toggle sidebar"
            onSelect={() => runAction(() => store.setSidebarOpen(!sidebarOpen))}
          >
            <PanelLeftIcon className="mr-2 h-4 w-4" />
            <span>{sidebarOpen ? "Hide Sidebar" : "Show Sidebar"}</span>
          </CommandItem>
          <CommandItem
            value="export md"
            onSelect={() => {
              runAction(() => {
                const fileId = useEditorStore.getState().selectedFileId;
                if (!fileId) return;
                onExportDialog();
              });
            }}
          >
            <DownloadIcon className="mr-2 h-4 w-4" />
            <span>Export as .md</span>
          </CommandItem>
          <CommandItem
            value="toggle preview"
            onSelect={() =>
              runAction(() => {
                const modes: Array<"editor" | "preview" | "split"> = ["editor", "split", "preview"];
                const currentIndex = modes.indexOf(viewMode);
                const nextMode = modes[(currentIndex + 1) % modes.length];
                store.setViewMode(nextMode);
              })
            }
          >
            {viewMode === "editor" ? (
              <FileTextIcon className="mr-2 h-4 w-4" />
            ) : viewMode === "split" ? (
              <Columns2Icon className="mr-2 h-4 w-4" />
            ) : (
              <EyeIcon className="mr-2 h-4 w-4" />
            )}
            <span>Toggle Preview</span>
            <CommandShortcut>Ctrl+P</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="find and replace"
            onSelect={() => runAction(onToggleFindReplace)}
          >
            <span className="mr-2 h-4 w-4 flex items-center justify-center text-xs font-mono font-bold">F</span>
            <span>Find &amp; Replace</span>
            <CommandShortcut>Ctrl+F</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="writing statistics"
            onSelect={() => runAction(onOpenStats)}
          >
            <BarChart3Icon className="mr-2 h-4 w-4" />
            <span>Writing Statistics</span>
          </CommandItem>
          <CommandItem
            value="keyboard shortcuts"
            onSelect={() => runAction(onOpenShortcuts)}
          >
            <span className="mr-2 h-4 w-4 flex items-center justify-center text-xs font-mono">⌨</span>
            <span>Keyboard Shortcuts</span>
            <CommandShortcut>Ctrl+/</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="zen mode"
            onSelect={() => runAction(onToggleZenMode)}
          >
            <Maximize2Icon className="mr-2 h-4 w-4" />
            <span>{zenMode ? "Exit Zen Mode" : "Zen Mode"}</span>
            <CommandShortcut>Ctrl+Shift+Z</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="snippets"
            onSelect={() => runAction(onOpenSnippets)}
          >
            <SparklesIcon className="mr-2 h-4 w-4" />
            <span>Snippet Templates</span>
            <CommandShortcut>Ctrl+Shift+S</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="search in files"
            onSelect={() => runAction(onOpenSearch)}
          >
            <SearchIcon className="mr-2 h-4 w-4" />
            <span>Search in Files</span>
            <CommandShortcut>Ctrl+Shift+F</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="version history"
            onSelect={() => runAction(onVersionHistory)}
          >
            <HistoryIcon className="mr-2 h-4 w-4" />
            <span>Version History</span>
            <CommandShortcut>Ctrl+Shift+H</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="export"
            onSelect={() => runAction(onExportDialog)}
          >
            <DownloadIcon className="mr-2 h-4 w-4" />
            <span>Export</span>
            <CommandShortcut>Ctrl+Shift+E</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="generate table of contents"
            onSelect={() => runAction(onGenerateTOC)}
          >
            <ListTreeIcon className="mr-2 h-4 w-4" />
            <span>Generate Table of Contents</span>
            <CommandShortcut>Ctrl+Shift+T</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="insert emoji"
            onSelect={() => runAction(onInsertEmoji)}
          >
            <SmileIcon className="mr-2 h-4 w-4" />
            <span>Insert Emoji</span>
          </CommandItem>
          <CommandItem
            value="toggle word wrap"
            onSelect={() => runAction(onToggleWordWrap)}
          >
            <WrapTextIcon className="mr-2 h-4 w-4" />
            <span>Toggle Word Wrap</span>
            <CommandShortcut>Alt+Z</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="toggle minimap"
            onSelect={() => runAction(onToggleMinimap)}
          >
            <MapIcon className="mr-2 h-4 w-4" />
            <span>Toggle Minimap</span>
          </CommandItem>
          <CommandItem
            value="ai writing assistant"
            onSelect={() => runAction(() => useEditorStore.getState().setAiAssistantOpen(!useEditorStore.getState().aiAssistantOpen))}
          >
            <Wand2Icon className="mr-2 h-4 w-4" />
            <span>AI Writing Assistant</span>
            <CommandShortcut>Ctrl+Shift+A</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="insert table"
            onSelect={() => runAction(() => useEditorStore.getState().setTableWizardOpen(true))}
          >
            <Table2Icon className="mr-2 h-4 w-4" />
            <span>Insert Table</span>
          </CommandItem>
          {onToggleHistory && (
            <CommandItem
              value="file history"
              onSelect={() => runAction(onToggleHistory)}
            >
              <ClockIcon className="mr-2 h-4 w-4" />
              <span>File History</span>
              <CommandShortcut>Ctrl+Z</CommandShortcut>
            </CommandItem>
          )}
          <CommandItem
            value="typewriter mode"
            onSelect={() => runAction(() => useEditorStore.getState().setTypewriterMode(!useEditorStore.getState().typewriterMode))}
          >
            <AlignCenterIcon className="mr-2 h-4 w-4" />
            <span>{useEditorStore.getState().typewriterMode ? "Exit Typewriter Mode" : "Typewriter Mode"}</span>
            <CommandShortcut>Ctrl+Shift+M</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="print preview"
            onSelect={() => runAction(() => {})}
          >
            <PrinterIcon className="mr-2 h-4 w-4" />
            <span>Print Preview</span>
            <CommandShortcut>Ctrl+Shift+P</CommandShortcut>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        {/* Format Commands */}
        <CommandGroup heading="Format">
          <CommandItem
            value="bold"
            onSelect={() => handleFormat("**bold**", 2)}
          >
            <BoldIcon className="mr-2 h-4 w-4" />
            <span>Bold</span>
            <CommandShortcut>Ctrl+B</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="italic"
            onSelect={() => handleFormat("*italic*", 1)}
          >
            <ItalicIcon className="mr-2 h-4 w-4" />
            <span>Italic</span>
            <CommandShortcut>Ctrl+I</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="heading 1"
            onSelect={() => handleFormat("# Heading 1\n", 2)}
          >
            <Heading1Icon className="mr-2 h-4 w-4" />
            <span>Heading 1</span>
          </CommandItem>
          <CommandItem
            value="heading 2"
            onSelect={() => handleFormat("## Heading 2\n", 3)}
          >
            <Heading2Icon className="mr-2 h-4 w-4" />
            <span>Heading 2</span>
          </CommandItem>
          <CommandItem
            value="heading 3"
            onSelect={() => handleFormat("### Heading 3\n", 4)}
          >
            <Heading3Icon className="mr-2 h-4 w-4" />
            <span>Heading 3</span>
          </CommandItem>
          <CommandItem
            value="inline code"
            onSelect={() => handleFormat("`code`", 1)}
          >
            <CodeIcon className="mr-2 h-4 w-4" />
            <span>Inline Code</span>
          </CommandItem>
          <CommandItem
            value="link"
            onSelect={() => handleFormat("[link text](url)", 1)}
          >
            <LinkIcon className="mr-2 h-4 w-4" />
            <span>Insert Link</span>
          </CommandItem>
          <CommandItem
            value="unordered list"
            onSelect={() => handleFormat("- Item\n- Item\n", 2)}
          >
            <ListIcon className="mr-2 h-4 w-4" />
            <span>Unordered List</span>
          </CommandItem>
          <CommandItem
            value="ordered list"
            onSelect={() => handleFormat("1. Item\n2. Item\n", 2)}
          >
            <ListOrderedIcon className="mr-2 h-4 w-4" />
            <span>Ordered List</span>
          </CommandItem>
          <CommandItem
            value="blockquote"
            onSelect={() => handleFormat("> Quote\n", 2)}
          >
            <QuoteIcon className="mr-2 h-4 w-4" />
            <span>Blockquote</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        {/* All Files */}
        <CommandGroup heading="All Files">
          {/* Root files */}
          {filesByFolder.rootFiles.map((file) => (
            <CommandItem
              key={file.id}
              value={`file-${file.name}`}
              onSelect={() => handleSelectFile(file.id)}
            >
              <FileTextIcon className="mr-2 h-4 w-4 text-muted-foreground" />
              <span>{file.name}</span>
              {selectedFileId === file.id && (
                <span className="ml-2 text-xs text-emerald-500">current</span>
              )}
            </CommandItem>
          ))}

          {/* Folder-grouped files */}
          {Array.from(filesByFolder.folderMap.entries()).map(([folderId, folderFiles]) => {
            const folder = folders.find((f) => f.id === folderId);
            const folderName = folder?.name || "Unknown Folder";
            return folderFiles.map((file) => (
              <CommandItem
                key={file.id}
                value={`file-${folderName}/${file.name}`}
                onSelect={() => handleSelectFile(file.id)}
              >
                <FileTextIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                <span>{file.name}</span>
                <span className="ml-2 text-xs text-muted-foreground">{folderName}/</span>
                {selectedFileId === file.id && (
                  <span className="ml-2 text-xs text-emerald-500">current</span>
                )}
              </CommandItem>
            ));
          })}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
