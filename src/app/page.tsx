"use client";

import React, { useCallback, useRef, useEffect, useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { useEditorStore } from "@/store/editor-store";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable";
import FileTree from "@/components/editor/file-tree";
import MarkdownEditor from "@/components/editor/markdown-editor";
import MarkdownPreview from "@/components/editor/markdown-preview";
import EditorToolbar from "@/components/editor/editor-toolbar";
import MoveDialog from "@/components/editor/move-dialog";
import NewItemDialog from "@/components/editor/new-item-dialog";
import WelcomeScreen from "@/components/editor/welcome-screen";
import DeleteConfirmDialog from "@/components/editor/delete-confirm-dialog";
import StatusBar from "@/components/editor/status-bar";
import ShortcutsDialog from "@/components/editor/shortcuts-dialog";
import TabBar from "@/components/editor/tab-bar";
import TableOfContents from "@/components/editor/table-of-contents";
import CommandPalette from "@/components/editor/command-palette";
import FindReplaceBar from "@/components/editor/find-replace-bar";
import StatsDialog from "@/components/editor/stats-dialog";
import ImageLightbox from "@/components/editor/image-lightbox";
import ZenModeToolbar from "@/components/editor/zen-mode";
import SnippetDialog from "@/components/editor/snippet-dialog";
import SearchDialog from "@/components/editor/search-dialog";
import VersionHistory from "@/components/editor/version-history";
import ExportDialog from "@/components/editor/export-dialog";
import NotificationCenter from "@/components/editor/notification-center";
import Minimap from "@/components/editor/minimap";
import ThemeSelector from "@/components/editor/theme-selector";
import AIAssistantPanel from "@/components/editor/ai-assistant";
import FileTagsDialog from "@/components/editor/file-tags-dialog";
import TableWizard from "@/components/editor/table-wizard";
import HistoryPanel from "@/components/editor/history-panel";
import PreviewContextMenu from "@/components/editor/preview-context-menu";
import TypewriterMode from "@/components/editor/typewriter-mode";
import PrintPreviewDialog from "@/components/editor/print-preview-dialog";
import EmojiPicker from "@/components/editor/emoji-picker";

// Dynamically import RichEditor to avoid SSR issues (uses Lexical)
const RichEditor = dynamic(() => import("@/components/editor/rich-editor"), { ssr: false });
import { applyThemeToCSS } from "@/components/editor/theme-selector";
import { generateTOC } from "@/lib/generate-toc";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  SunIcon,
  MoonIcon,
  PenLineIcon,
  MenuIcon,
  FolderIcon,
  ChevronRightIcon,
  FileTextIcon,
  EyeIcon,
  SparklesIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { parseImagesFromMarkdown } from "@/lib/markdown-assets";

// Track active content for auto-save dependency
function useActiveContent() {
  const activeContent = useEditorStore((s) => s.activeContent);
  return activeContent;
}

// Breadcrumb component
function Breadcrumb() {
  const { selectedFileId, files, folders, selectFile, setSidebarOpen, zenMode } = useEditorStore();

  const breadcrumbItems = useMemo(() => {
    if (!selectedFileId) return [];
    const file = files.find((f) => f.id === selectedFileId);
    if (!file) return [];

    const path: Array<{ id: string | null; name: string; type: "root" | "folder" | "file" }> = [];

    // Build folder path
    if (file.folderId) {
      const folderChain: Array<{ id: string; name: string }> = [];
      let currentId: string | null = file.folderId;

      while (currentId) {
        const folder = folders.find((f) => f.id === currentId);
        if (folder) {
          folderChain.unshift({ id: folder.id, name: folder.name });
          currentId = folder.parentId;
        } else {
          break;
        }
      }

      for (const folder of folderChain) {
        path.push({ id: folder.id, name: folder.name, type: "folder" });
      }
    }

    // Add file
    path.push({ id: file.id, name: file.name, type: "file" });

    return path;
  }, [selectedFileId, files, folders]);

  if (breadcrumbItems.length === 0 || zenMode) return null;

  return (
    <div className="flex items-center gap-1.5 px-3 py-1 text-xs overflow-x-auto border-b bg-muted/20 shrink-0 scrollbar-none"
      style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
    >
      {/* Root segment */}
      <button
        className="flex items-center gap-0.5 text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded px-1.5 py-0.5 transition-colors shrink-0 min-w-0"
        onClick={() => {
          selectFile(null);
          setSidebarOpen(true);
        }}
      >
        <FolderIcon className="h-3 w-3 shrink-0" />
        <span className="truncate">Root</span>
      </button>

      <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden">
        {breadcrumbItems.map((item, idx) => (
          <React.Fragment key={`${item.type}-${item.id}-${idx}`}>
            <ChevronRightIcon className="h-2.5 w-2.5 text-muted-foreground/30 shrink-0" />
            {item.type === "file" ? (
              <span className="text-foreground font-medium truncate min-w-0">
                {item.name}
              </span>
            ) : (
              <button
                className="text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded px-1.5 py-0.5 transition-colors truncate min-w-0"
                onClick={() => setSidebarOpen(true)}
              >
                {item.name}
              </button>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

// Media query hook for mobile detection using useSyncExternalStore
function useIsMobile() {
  const subscribe = useCallback((callback: () => void) => {
    const mql = window.matchMedia("(max-width: 767px)");
    mql.addEventListener("change", callback);
    return () => mql.removeEventListener("change", callback);
  }, []);

  const getSnapshot = useCallback(() => {
    return window.matchMedia("(max-width: 767px)").matches;
  }, []);

  const getServerSnapshot = useCallback(() => {
    return false;
  }, []);

  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

const subscribeToClientMount = () => () => {};

function useHasMounted() {
  return React.useSyncExternalStore(
    subscribeToClientMount,
    () => true,
    () => false
  );
}

export default function HomePage() {
  const {
    fetchTree,
    fetchVaults,
    viewMode,
    sidebarOpen,
    selectedFileId,
    activeContent,
    isDirty,
    files,
    cursorPosition,
    selectionLength,
    openFiles,
    tocVisible,
    zenMode,
    setZenMode,
    setViewMode,
    wordWrap,
    setWordWrap,
    minimapVisible,
    setMinimapVisible,
    editorTheme,
    aiAssistantOpen,
    setAiAssistantOpen,
    tableWizardOpen,
    setTableWizardOpen,
    fileTagsDialogFileId,
    setFileTagsDialogFileId,
    fileTags,
    mobileActivePanel,
    setMobileActivePanel,
    editorMode,
    setEditorMode,
    setActiveContent,
  } = useEditorStore();

  const { theme, setTheme } = useTheme();
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const editorScrollRef = useRef<HTMLTextAreaElement | null>(null);
  const previewScrollRef = useRef<HTMLDivElement | null>(null);
  const mounted = useHasMounted();
  const isMobile = useIsMobile();
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  // On mobile, close sheet when a file is selected
  useEffect(() => {
    if (isMobile && selectedFileId) {
      const frame = requestAnimationFrame(() => setMobileSheetOpen(false));
      return () => cancelAnimationFrame(frame);
    }
  }, [selectedFileId, isMobile]);

  // Apply editor theme CSS on mount
  useEffect(() => {
    applyThemeToCSS(editorTheme as any);
  }, [editorTheme]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const storedMode = localStorage.getItem("collabmd-editor-mode");
      if (storedMode === "rich" || storedMode === "source") {
        useEditorStore.getState().setEditorMode(storedMode);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Zen mode body class management
  useEffect(() => {
    if (zenMode) {
      document.body.classList.add("overflow-hidden", "zen-active");
    } else {
      document.body.classList.remove("overflow-hidden", "zen-active");
    }
    return () => {
      document.body.classList.remove("overflow-hidden", "zen-active");
    };
  }, [zenMode]);

  // Auto-save
  const content = useActiveContent();
  const autoSaveRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastShownRef = useRef(false);

  useEffect(() => {
    if (autoSaveRef.current) {
      clearTimeout(autoSaveRef.current);
    }
    if (isDirty && selectedFileId) {
      autoSaveRef.current = setTimeout(async () => {
        try {
          await useEditorStore.getState().saveContent();
          const state = useEditorStore.getState();
          const fileName = state.files.find((f) => f.id === state.selectedFileId)?.name || "File";
          useEditorStore.getState().addNotification("save", `Saved "${fileName}"`, state.selectedFileId || undefined);
          toast.success("Saved", { duration: 1500 });
        } catch {
          toast.error("Failed to save");
        }
      }, 2000);
    }
    return () => {
      if (autoSaveRef.current) {
        clearTimeout(autoSaveRef.current);
      }
    };
  }, [content, isDirty, selectedFileId]);

  // Initial data fetch
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      void fetchTree();
    });
    return () => cancelAnimationFrame(frame);
  }, [fetchTree]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      void fetchVaults();
    });
    return () => cancelAnimationFrame(frame);
  }, [fetchVaults]);

  // Dialog states
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [moveItem, setMoveItem] = useState<{
    id: string;
    type: "file" | "folder";
  } | null>(null);

  const [newItemDialogOpen, setNewItemDialogOpen] = useState(false);
  const [newItemType, setNewItemType] = useState<"file" | "folder">("file");
  const [newItemFolderId, setNewItemFolderId] = useState<string | null>(null);

  // Delete confirmation state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState<{
    id: string;
    name: string;
    type: "file" | "folder";
  } | null>(null);

  // Shortcuts dialog state
  const [shortcutsDialogOpen, setShortcutsDialogOpen] = useState(false);

  // Command palette state
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // Find & replace state
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findReplaceMode, setFindReplaceMode] = useState<"find" | "replace">("find");

  // Stats dialog state
  const [statsDialogOpen, setStatsDialogOpen] = useState(false);

  // Image lightbox state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImages, setLightboxImages] = useState<Array<{ src: string; alt: string }>>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxKey, setLightboxKey] = useState(0);

  // Snippet dialog state
  const [snippetDialogOpen, setSnippetDialogOpen] = useState(false);

  // Search dialog state
  const [searchDialogOpen, setSearchDialogOpen] = useState(false);

  // Version history state
  const [versionHistoryOpen, setVersionHistoryOpen] = useState(false);

  // Export dialog state
  const [exportDialogOpen, setExportDialogOpen] = useState(false);

  // History panel state
  const [historyPanelOpen, setHistoryPanelOpen] = useState(false);

  // Print preview state
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);

  // Drag & drop state
  const [isDragging, setIsDragging] = useState(false);

  // Table wizard edit mode state
  const [existingTableMd, setExistingTableMd] = useState<string | null>(null);

  // File tags dialog file name
  const fileTagsDialogFileName = useMemo(() => {
    if (!fileTagsDialogFileId) return "";
    return files.find((f) => f.id === fileTagsDialogFileId)?.name || "";
  }, [fileTagsDialogFileId, files]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const editorFadeKey = selectedFileId || "welcome";

  // Handlers
  const handleNewFile = useCallback(
    (folderId: string | null, name?: string) => {
      if (name) {
        useEditorStore.getState().createFile(name, folderId).then((file) => {
          if (file) {
            useEditorStore.getState().addNotification("create", `Created "${file.name}"`, file.id);
          }
        });
      } else {
        setNewItemType("file");
        setNewItemFolderId(folderId);
        setNewItemDialogOpen(true);
      }
    },
    []
  );

  const handleNewFolder = useCallback(
    (folderId: string | null, name?: string) => {
      if (name) {
        useEditorStore.getState().createFolder(name, folderId).then((folder) => {
          if (folder) {
            useEditorStore.getState().addNotification("create", `Created folder "${folder.name}"`);
          }
        });
      } else {
        setNewItemType("folder");
        setNewItemFolderId(folderId);
        setNewItemDialogOpen(true);
      }
    },
    []
  );

  const handleRename = useCallback(
    async (id: string, name: string, type: "file" | "folder") => {
      try {
        if (type === "file") {
          await useEditorStore.getState().renameFile(id, name);
        } else {
          await useEditorStore.getState().renameFolder(id, name);
        }
        useEditorStore.getState().addNotification("rename", `Renamed ${type} to "${name}"`, type === "file" ? id : undefined);
        toast.success(`Renamed to "${name}"`);
      } catch {
        toast.error("Failed to rename");
      }
    },
    []
  );

  // Delete handler now shows confirmation dialog first
  const handleDeleteRequest = useCallback(
    (id: string, type: "file" | "folder") => {
      // Find the item name for the confirmation dialog
      const store = useEditorStore.getState();
      if (type === "file") {
        const file = store.files.find((f) => f.id === id);
        setDeleteItem({ id, name: file?.name || "Unknown file", type });
      } else {
        const folder = store.folders.find((f) => f.id === id);
        setDeleteItem({ id, name: folder?.name || "Unknown folder", type });
      }
      setDeleteDialogOpen(true);
    },
    []
  );

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteItem) return;
    try {
      if (deleteItem.type === "file") {
        await useEditorStore.getState().deleteFile(deleteItem.id);
      } else {
        await useEditorStore.getState().deleteFolder(deleteItem.id);
      }
      useEditorStore.getState().addNotification("delete", `Deleted "${deleteItem.name}"`);
      toast.success(`Deleted "${deleteItem.name}"`);
    } catch {
      toast.error("Failed to delete");
    } finally {
      setDeleteDialogOpen(false);
      setDeleteItem(null);
    }
  }, [deleteItem]);

  const handleMove = useCallback(
    (id: string, type: "file" | "folder") => {
      const store = useEditorStore.getState();
      const itemName = type === "file"
        ? store.files.find((f) => f.id === id)?.name
        : store.folders.find((f) => f.id === id)?.name;
      // We'll add the notification after the move completes
      setMoveItem({ id, type });
      setMoveDialogOpen(true);
    },
    []
  );

  // Helper to get the current active textarea, re-querying DOM if ref is stale
  const getActiveTextarea = useCallback(() => {
    // Try the stored ref first
    if (editorRef.current && editorRef.current.isConnected) {
      return editorRef.current;
    }
    // Re-query DOM for the active editor textarea
    const textarea = document.querySelector(
      '.editor-textarea textarea'
    ) as HTMLTextAreaElement | null;
    if (textarea) {
      editorRef.current = textarea;
    }
    return textarea;
  }, []);

  // Insert markdown link at cursor position in the editor textarea
  const insertAtCursor = useCallback(
    (text: string, cursorOffset?: number) => {
      const textarea = getActiveTextarea();
      if (!textarea) return;

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      // Read content from store instead of textarea.value to avoid stale ref issues
      const value = useEditorStore.getState().activeContent;
      const newValue = value.substring(0, start) + text + value.substring(end);

      useEditorStore.getState().setActiveContent(newValue);

      requestAnimationFrame(() => {
        if (cursorOffset !== undefined) {
          textarea.selectionStart = textarea.selectionEnd = start + cursorOffset;
        } else {
          textarea.selectionStart = textarea.selectionEnd =
            start + text.length;
        }
        textarea.focus();
      });
    },
    [getActiveTextarea]
  );

  // Insert a markdown image link (from paste/drop)
  const handleInsertLink = useCallback(
    (mdLink: string) => {
      insertAtCursor(`\n${mdLink}\n`);
    },
    [insertAtCursor]
  );

  // Image upload from toolbar
  const handleRequestImageUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileInputChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const filesList = e.target.files;
      if (!filesList || filesList.length === 0) return;

      const currentSelectedFileId = useEditorStore.getState().selectedFileId;
      if (!currentSelectedFileId) {
        toast.error("Please select a file first");
        return;
      }

      let successCount = 0;
      for (const file of Array.from(filesList)) {
        if (file.type.startsWith("image/")) {
          try {
            const mdLink = await useEditorStore
              .getState()
              .uploadAttachment(currentSelectedFileId, file);
            if (mdLink) {
              insertAtCursor(`\n${mdLink}\n`);
              successCount++;
            } else {
              toast.error(`Failed to upload "${file.name}"`);
            }
          } catch (err) {
            console.error("Image upload failed:", err);
            toast.error(`Failed to upload "${file.name}"`);
          }
        } else {
          toast.error(`Only image files are supported (got ${file.type || "unknown type"})`);
        }
      }

      if (successCount > 0) {
        toast.success(`Uploaded ${successCount} image${successCount > 1 ? "s" : ""}`);
      }

      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [insertAtCursor]
  );

  // Export handler - now opens the export dialog
  const handleExport = useCallback(() => {
    setExportDialogOpen(true);
  }, []);

  // Generate TOC handler
  const handleGenerateTOC = useCallback(() => {
    const store = useEditorStore.getState();
    if (!store.activeContent.trim()) {
      toast.error("No content to generate TOC from");
      return;
    }
    const toc = generateTOC(store.activeContent);
    if (!toc) {
      toast.error("No headings found in the document");
      return;
    }
    // Insert TOC at the top of the document
    const newContent = toc + "\n---\n\n" + store.activeContent;
    store.setActiveContent(newContent);
    toast.success("Table of Contents generated");
  }, []);

  // Image click handler for lightbox
  const handleImageClick = useCallback((src: string, alt: string) => {
    const allImages = parseImagesFromMarkdown(activeContent, selectedFileId);
    const clickedIndex = allImages.findIndex((img) => img.src === src);
    setLightboxImages(allImages);
    setLightboxIndex(clickedIndex >= 0 ? clickedIndex : 0);
    setLightboxKey((prev) => prev + 1);
    setLightboxOpen(true);
  }, [activeContent, selectedFileId]);

  // Toggle find/replace
  const toggleFindReplace = useCallback((mode?: "find" | "replace") => {
    setShowFindReplace((prev) => {
      if (prev) {
        return false; // close if already open
      }
      setFindReplaceMode(mode || "find");
      return true;
    });
  }, []);

  // Version history handler
  const handleVersionHistory = useCallback(() => {
    setVersionHistoryOpen(true);
  }, []);

  // Zen mode handler
  const enterZenMode = useCallback(() => {
    // Force split view if currently in preview-only
    const store = useEditorStore.getState();
    if (store.viewMode === "preview") {
      store.setViewMode("split");
    }
    setZenMode(true);
  }, [setZenMode]);

  const exitZenMode = useCallback(() => {
    setZenMode(false);
  }, [setZenMode]);

  const toggleZenMode = useCallback(() => {
    if (zenMode) {
      exitZenMode();
    } else {
      enterZenMode();
    }
  }, [zenMode, enterZenMode, exitZenMode]);

  // Snippet insert handler
  const handleSnippetInsert = useCallback((snippetContent: string) => {
    insertAtCursor(snippetContent);
  }, [insertAtCursor]);

  // Emoji insert handler
  const handleInsertEmoji = useCallback((emoji: string) => {
    insertAtCursor(emoji);
  }, [insertAtCursor]);

  // Floating toolbar format handler
  const handleFloatingFormat = useCallback((type: "bold" | "italic" | "code" | "link" | "copy") => {
    switch (type) {
      case "bold":
        insertAtCursor("**bold**", 2);
        break;
      case "italic":
        insertAtCursor("*italic*", 1);
        break;
      case "code":
        insertAtCursor("`code`", 1);
        break;
      case "link":
        insertAtCursor("[link text](url)", 1);
        break;
    }
  }, [insertAtCursor]);

  // Table wizard insert handler
  const handleTableInsert = useCallback(
    (mdTable: string) => {
      insertAtCursor("\n" + mdTable + "\n");
      toast.success("Table inserted");
    },
    [insertAtCursor]
  );

  // Table wizard - detect if cursor is on a table line
  const handleTableWizardOpen = useCallback(
    (editMode?: boolean) => {
      if (editMode) {
        const textarea = editorRef.current;
        if (!textarea) {
          setExistingTableMd(null);
          setTableWizardOpen(true);
          return;
        }
        const lines = textarea.value.split("\n");
        const cursorPos = textarea.selectionStart;
        const currentLine = textarea.value.substring(0, cursorPos).split("\n").length - 1;
        // Find table boundaries
        let tableStart = -1;
        let tableEnd = -1;
        for (let i = currentLine; i >= 0; i--) {
          if (lines[i].includes("|")) {
            tableStart = i;
          } else {
            break;
          }
        }
        if (tableStart >= 0) {
          for (let i = tableStart; i < lines.length; i++) {
            if (lines[i].includes("|")) {
              tableEnd = i;
            } else {
              break;
            }
          }
        }
        if (tableStart >= 0 && tableEnd >= 0) {
          setExistingTableMd(lines.slice(tableStart, tableEnd + 1).join("\n"));
        } else {
          setExistingTableMd(null);
        }
      } else {
        setExistingTableMd(null);
      }
      setTableWizardOpen(true);
    },
    [setTableWizardOpen]
  );

  // History panel toggle handler
  const handleToggleHistoryPanel = useCallback(() => {
    setHistoryPanelOpen((prev) => !prev);
  }, []);

  // Typewriter mode toggle
  const handleToggleTypewriterMode = useCallback(() => {
    const store = useEditorStore.getState();
    store.setTypewriterMode(!store.typewriterMode);
  }, []);

  // Print preview toggle
  const handlePrintPreview = useCallback(() => {
    setPrintPreviewOpen(true);
  }, []);

  // Drag & drop handlers for .md file import
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.types.includes("Files")) {
      setIsDragging(true);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Only set false if leaving the main element (not a child)
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX <= rect.left || e.clientX >= rect.right || e.clientY <= rect.top || e.clientY >= rect.bottom) {
      setIsDragging(false);
    }
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const filesList = e.dataTransfer.files;
    if (!filesList || filesList.length === 0) return;

    const mdFiles = Array.from(filesList).filter((f) =>
      f.name.endsWith(".md") || f.name.endsWith(".markdown") || f.name.endsWith(".txt")
    );

    if (mdFiles.length === 0) {
      toast.error("Only .md, .markdown, or .txt files can be imported");
      return;
    }

    for (const file of mdFiles) {
      try {
        const text = await file.text();
        const fileName = file.name.replace(/\.(md|markdown|txt)$/, "") + ".md";
        const newFile = await useEditorStore.getState().createFile(fileName);
        if (newFile) {
          useEditorStore.getState().setActiveContent(text);
          toast.success(`Imported: ${file.name}`);
        }
      } catch {
        toast.error(`Failed to import ${file.name}`);
      }
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape exits zen mode
      if (e.key === "Escape" && zenMode) {
        e.preventDefault();
        exitZenMode();
        return;
      }

      // Escape closes history panel
      if (e.key === "Escape" && historyPanelOpen) {
        e.preventDefault();
        setHistoryPanelOpen(false);
        return;
      }

      // Ctrl+Shift+A: AI Assistant
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "A") {
        e.preventDefault();
        setAiAssistantOpen(!aiAssistantOpen);
        return;
      }

      // Ctrl+Shift+Z (or Ctrl+Y): Redo history (when not in zen mode)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "Z" && !zenMode) {
        // Only handle if a file is selected and we have history
        const store = useEditorStore.getState();
        if (store.selectedFileId && store.fileHistory.length > 0) {
          e.preventDefault();
          store.redoHistory();
          return;
        }
        // Otherwise, toggle zen mode
        toggleZenMode();
        return;
      }

      // Ctrl+Y: Redo (alias)
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === "y") {
        e.preventDefault();
        useEditorStore.getState().redoHistory();
        return;
      }

      // Ctrl+Z: Undo history (when not in zen mode conflict)
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === "z" && !zenMode) {
        const store = useEditorStore.getState();
        if (store.selectedFileId && store.fileHistory.length > 0) {
          e.preventDefault();
          store.undoHistory();
          return;
        }
      }

      // Ctrl+Shift+S: Snippets
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "S") {
        e.preventDefault();
        setSnippetDialogOpen(true);
        return;
      }

      // Ctrl+Shift+F: Search in files
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "F") {
        e.preventDefault();
        setSearchDialogOpen(true);
        return;
      }

      // Ctrl+Shift+H: Version History
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "H") {
        e.preventDefault();
        setVersionHistoryOpen(true);
        return;
      }

      // Ctrl+Shift+E: Toggle Rich/Source editor mode (overrides Export dialog)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "E") {
        e.preventDefault();
        const store = useEditorStore.getState();
        store.setEditorMode(store.editorMode === "rich" ? "source" : "rich");
        return;
      }

      // Ctrl+Shift+T: Generate TOC
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "T") {
        e.preventDefault();
        handleGenerateTOC();
        return;
      }

      // Ctrl+K: Command palette
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
        return;
      }
      // Ctrl+F: Find
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === "f") {
        e.preventDefault();
        setFindReplaceMode("find");
        setShowFindReplace(true);
        return;
      }
      // Ctrl+H: Find & Replace
      if ((e.ctrlKey || e.metaKey) && e.key === "h") {
        e.preventDefault();
        setFindReplaceMode("replace");
        setShowFindReplace(true);
        return;
      }
      // Ctrl+Shift+N: New folder
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "N") {
        e.preventDefault();
        setNewItemType("folder");
        setNewItemFolderId(null);
        setNewItemDialogOpen(true);
      }
      // Ctrl+N: New file
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === "n") {
        e.preventDefault();
        setNewItemType("file");
        setNewItemFolderId(null);
        setNewItemDialogOpen(true);
      }
      // Ctrl+P: Toggle preview
      if ((e.ctrlKey || e.metaKey) && e.key === "p") {
        e.preventDefault();
        const store = useEditorStore.getState();
        const modes: Array<"editor" | "preview" | "split"> = [
          "editor",
          "split",
          "preview",
        ];
        const currentIndex = modes.indexOf(store.viewMode);
        const nextMode = modes[(currentIndex + 1) % modes.length];
        store.setViewMode(nextMode);
      }
      // Ctrl+/: Show shortcuts
      if ((e.ctrlKey || e.metaKey) && e.key === "/") {
        e.preventDefault();
        setShortcutsDialogOpen(true);
      }
      // F2: Rename selected file
      if (e.key === "F2" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        const store = useEditorStore.getState();
        if (store.selectedFileId) {
          store.startRename(store.selectedFileId);
        }
      }
      // Alt+Z: Toggle word wrap
      if (e.altKey && e.key === "z" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        useEditorStore.getState().setWordWrap(!useEditorStore.getState().wordWrap);
      }
      // Ctrl+Shift+M: Toggle typewriter mode
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "M") {
        e.preventDefault();
        handleToggleTypewriterMode();
        return;
      }
      // Ctrl+Shift+P: Print preview
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "P") {
        e.preventDefault();
        setPrintPreviewOpen(true);
        return;
      }
      // Ctrl+E: Toggle emoji picker
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === "e") {
        e.preventDefault();
        if (EmojiPicker && (EmojiPicker as any).__open) {
          (EmojiPicker as any).__open();
        }
        return;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [zenMode, exitZenMode, toggleZenMode, aiAssistantOpen, setAiAssistantOpen, historyPanelOpen]);

  // Get a ref to the textarea inside the MarkdownEditor
  const editorContentRef = useCallback(
    (node: HTMLTextAreaElement | null) => {
      if (node) {
        editorRef.current = node;
      }
    },
    []
  );

  // Find the textarea after render and keep ref updated
  useEffect(() => {
    const updateRef = () => {
      const textarea = document.querySelector(
        ".editor-textarea textarea"
      ) as HTMLTextAreaElement | null;
      if (textarea) {
        editorRef.current = textarea;
        return true;
      }
      return false;
    };
    // Initial find
    const interval = setInterval(() => {
      if (updateRef()) clearInterval(interval);
    }, 100);
    // Keep ref updated on DOM changes (view mode switches, etc.)
    const observer = new MutationObserver(() => updateRef());
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      clearInterval(interval);
      observer.disconnect();
    };
  }, []);

  // Determine if we show the welcome screen or editor
  const showWelcome = !selectedFileId && openFiles.length === 0;

  // Show breadcrumb only when a file is selected and not in zen mode
  const showBreadcrumb = !!selectedFileId && !zenMode;

  // Show TOC in preview/split mode and not in zen mode
  const showToc = (viewMode === "preview" || viewMode === "split") && tocVisible && selectedFileId && !zenMode;

  return (
    <div className={cn("h-screen flex flex-col bg-background", zenMode && "zen-active")}>
      {/* Header - hidden in zen mode */}
      {!zenMode && (
        <header className="flex items-center justify-between px-4 py-2 border-b bg-background/95 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            {/* Mobile hamburger menu */}
            {isMobile && (
              <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 md:hidden">
                    <MenuIcon className="h-4 w-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-72 p-0">
                  <FileTree
                    onNewFile={handleNewFile}
                    onNewFolder={handleNewFolder}
                    onRename={handleRename}
                    onDelete={handleDeleteRequest}
                    onMove={handleMove}
                    onManageTags={(id) => setFileTagsDialogFileId(id)}
                  />
                </SheetContent>
              </Sheet>
            )}
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-emerald-500 flex items-center justify-center shadow-sm">
                <PenLineIcon className="h-[18px] w-[18px] text-white" />
              </div>
              <h1 className="text-lg font-bold tracking-tight">
                Ink<span className="text-emerald-500">Vault</span>
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NotificationCenter />
            {/* Editor Mode Toggle: Rich / Source */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "h-8 w-8 hover:bg-accent/80 hover:scale-105 active:scale-95 transition-all duration-150",
                    editorMode === "rich" && "text-emerald-500"
                  )}
                  onClick={() => setEditorMode(editorMode === "rich" ? "source" : "rich")}
                >
                  {editorMode === "rich" ? (
                    <SparklesIcon className="h-4 w-4" />
                  ) : (
                    <FileTextIcon className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">
                {editorMode === "rich" ? "Rich Editor" : "Source Editor"}
                <kbd className="ml-2 text-[10px] font-mono bg-muted px-1 py-0.5 rounded">
                  Ctrl+Shift+E
                </kbd>
              </TooltipContent>
            </Tooltip>
            <ThemeSelector />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                >
                  {mounted ? (
                    theme === "dark" ? (
                      <SunIcon className="h-4 w-4" />
                    ) : (
                      <MoonIcon className="h-4 w-4" />
                    )
                  ) : (
                    <div className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">
                Toggle Theme
              </TooltipContent>
            </Tooltip>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main
        className="flex-1 flex overflow-hidden min-h-0 relative"
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <ResizablePanelGroup direction="horizontal">
          {/* Sidebar - hidden on mobile and in zen mode */}
          {sidebarOpen && !isMobile && !zenMode && (
            <>
              <ResizablePanel
                defaultSize={20}
                minSize={15}
                maxSize={35}
                className="border-r bg-sidebar shadow-[2px_0_8px_-2px_rgba(0,0,0,0.06)] dark:shadow-[2px_0_8px_-2px_rgba(0,0,0,0.2)]"
              >
                <FileTree
                  onNewFile={handleNewFile}
                  onNewFolder={handleNewFolder}
                  onRename={handleRename}
                  onDelete={handleDeleteRequest}
                  onMove={handleMove}
                  onManageTags={(id) => setFileTagsDialogFileId(id)}
                />
              </ResizablePanel>
              <ResizableHandle withHandle />
            </>
          )}

          {/* Editor Area */}
          <ResizablePanel defaultSize={sidebarOpen && !isMobile && !zenMode ? 80 : 100} minSize={45} className="overflow-hidden">
            {showWelcome ? (
              /* Welcome screen when no file selected */
              <WelcomeScreen
                onNewFile={() => handleNewFile(null)}
                onNewFolder={() => handleNewFolder(null)}
              />
            ) : (
              <div className="flex flex-col h-full">
                {/* Toolbar - hidden in zen mode and rich editor mode (MDXEditor has its own toolbar) */}
                {!zenMode && editorMode === "source" && (
                  <EditorToolbar
                    onInsertAtCursor={insertAtCursor}
                    onRequestImageUpload={handleRequestImageUpload}
                    onExport={handleExport}
                    onOpenShortcuts={() => setShortcutsDialogOpen(true)}
                    onOpenCommandPalette={() => setCommandPaletteOpen(true)}
                    onToggleFindReplace={() => toggleFindReplace("find")}
                    onOpenStats={() => setStatsDialogOpen(true)}
                    onToggleZenMode={toggleZenMode}
                    onOpenSnippets={() => setSnippetDialogOpen(true)}
                    onOpenSearch={() => setSearchDialogOpen(true)}
                    onVersionHistory={handleVersionHistory}
                    onGenerateTOC={handleGenerateTOC}
                    onInsertEmoji={handleInsertEmoji}
                    onToggleWordWrap={() => setWordWrap(!wordWrap)}
                    onToggleMinimap={() => setMinimapVisible(!minimapVisible)}
                    onOpenAIAssistant={() => setAiAssistantOpen(!aiAssistantOpen)}
                    onOpenTableWizard={() => handleTableWizardOpen(false)}
                    onOpenTableEdit={() => handleTableWizardOpen(true)}
                    onToggleHistory={handleToggleHistoryPanel}
                    onToggleTypewriterMode={handleToggleTypewriterMode}
                    onPrintPreview={handlePrintPreview}
                  />
                )}

                {/* Tab Bar - hidden in zen mode */}
                {!zenMode && <TabBar />}

                {/* Breadcrumb */}
                {showBreadcrumb && <Breadcrumb />}

                {/* Find & Replace Bar - only in source mode */}
                {editorMode === "source" && (
                  <FindReplaceBar
                    open={showFindReplace}
                    onClose={() => setShowFindReplace(false)}
                    mode={findReplaceMode}
                  />
                )}

                {/* Editor + Preview + AI Assistant */}
                <div className="flex-1 min-w-0 min-h-0 overflow-hidden flex flex-col w-full" key={editorFadeKey}>
                  {/* Rich Editor Mode - WYSIWYG editor takes full width */}
                  {editorMode === "rich" && (
                    <div className="h-full min-h-0 flex-1 min-w-0 w-full animate-view-mode-enter">
                      <RichEditor
                        content={activeContent}
                        onContentChange={setActiveContent}
                        fileId={selectedFileId}
                      />
                    </div>
                  )}

                  {/* Source Editor Mode - existing textarea + preview */}
                  {editorMode === "source" && (
                    <>
                      {/* Mobile panel toggle - shown when in split view on mobile */}
                      {isMobile && viewMode === "split" && (
                        <div className="mobile-panel-toggle">
                          <button
                            className={cn(
                              "active",
                              mobileActivePanel === "editor" || undefined
                            )}
                            onClick={() => setMobileActivePanel("editor")}
                          >
                            <FileTextIcon className="h-3.5 w-3.5" />
                            Editor
                          </button>
                          <button
                            className={cn(
                              "active",
                              mobileActivePanel === "preview" || undefined
                            )}
                            onClick={() => setMobileActivePanel("preview")}
                          >
                            <EyeIcon className="h-3.5 w-3.5" />
                            Preview
                          </button>
                        </div>
                      )}
                      <div className="flex-1 min-w-0 min-h-0 overflow-hidden flex w-full">
                        {viewMode === "editor" && (
                          <div className="h-full min-h-0 flex-1 min-w-0 flex w-full editor-textarea animate-view-mode-enter">
                            <TypewriterMode>
                              <MarkdownEditor
                                onInsertLink={handleInsertLink}
                                editorScrollRef={editorScrollRef}
                              />
                            </TypewriterMode>
                            {minimapVisible && viewMode === "editor" && <Minimap />}
                          </div>
                        )}
                        {aiAssistantOpen && <AIAssistantPanel onInsertAtCursor={insertAtCursor} />}
                        {viewMode === "preview" && (
                          <div className="h-full flex-1 flex relative">
                            <div className="flex-1 min-w-0 h-full animate-view-mode-enter">
                              <PreviewContextMenu onSearchInFiles={() => setSearchDialogOpen(true)}>
                                <MarkdownPreview
                                  onImageClick={handleImageClick}
                                  previewScrollRef={previewScrollRef}
                                />
                              </PreviewContextMenu>
                            </div>
                            {showToc && <TableOfContents previewScrollRef={previewScrollRef} />}
                          </div>
                        )}
                        {viewMode === "split" && !isMobile && (
                          <ResizablePanelGroup direction="horizontal">
                            <ResizablePanel defaultSize={50} minSize={15} maxSize={85}>
                              <div className="h-full min-h-0 w-full border-r-2 border-border/40 dark:border-foreground/8 editor-textarea animate-view-mode-enter flex">
                                <TypewriterMode>
                                  <MarkdownEditor
                                    onInsertLink={handleInsertLink}
                                    editorScrollRef={editorScrollRef}
                                    previewScrollRef={previewScrollRef}
                                  />
                                </TypewriterMode>
                                {minimapVisible && <Minimap />}
                              </div>
                            </ResizablePanel>
                            <ResizableHandle withHandle className="bg-emerald-500/30 hover:bg-emerald-500/60 transition-colors duration-200 after:bg-emerald-500/40 after:hover:bg-emerald-500/70" />
                            <ResizablePanel defaultSize={50} minSize={15} maxSize={85}>
                              <div className="h-full flex border-l border-border/60">
                                <div className="flex-1 min-w-0 h-full animate-view-mode-enter relative">
                                  <PreviewContextMenu onSearchInFiles={() => setSearchDialogOpen(true)}>
                                    <MarkdownPreview
                                      onImageClick={handleImageClick}
                                      editorScrollRef={editorScrollRef}
                                      previewScrollRef={previewScrollRef}
                                    />
                                  </PreviewContextMenu>
                                </div>
                                {showToc && <TableOfContents previewScrollRef={previewScrollRef} />}
                              </div>
                            </ResizablePanel>
                          </ResizablePanelGroup>
                        )}
                        {/* Mobile: show single panel based on mobileActivePanel */}
                        {viewMode === "split" && isMobile && (
                          <div className="h-full min-h-0 flex-1 flex animate-view-mode-enter">
                            {mobileActivePanel === "editor" ? (
                              <>
                                <TypewriterMode>
                                  <MarkdownEditor
                                    onInsertLink={handleInsertLink}
                                    editorScrollRef={editorScrollRef}
                                  />
                                </TypewriterMode>
                                {minimapVisible && <Minimap />}
                              </>
                            ) : (
                              <div className="flex-1 min-w-0 h-full">
                                <PreviewContextMenu onSearchInFiles={() => setSearchDialogOpen(true)}>
                                  <MarkdownPreview
                                    onImageClick={handleImageClick}
                                    previewScrollRef={previewScrollRef}
                                  />
                                </PreviewContextMenu>
                              </div>
                            )}
                          </div>
                        )}
                        {/* History Panel */}
                        {!zenMode && historyPanelOpen && selectedFileId && (
                          <HistoryPanel open={historyPanelOpen} onClose={() => setHistoryPanelOpen(false)} />
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* Status Bar - hidden in zen mode */}
                {!zenMode && (
                  <StatusBar
                    content={activeContent}
                    isDirty={isDirty}
                    selectedFileId={selectedFileId}
                    cursorPosition={cursorPosition}
                    selectionLength={selectionLength}
                    onStatsClick={() => setStatsDialogOpen(true)}
                  />
                )}
              </div>
            )}
          </ResizablePanel>
        </ResizablePanelGroup>
      </main>

      {/* Zen Mode Floating Toolbar */}
      <ZenModeToolbar
        onInsertAtCursor={insertAtCursor}
        onRequestImageUpload={handleRequestImageUpload}
        onExit={exitZenMode}
      />

      {/* Print Preview Dialog */}
      <PrintPreviewDialog
        open={printPreviewOpen}
        onOpenChange={setPrintPreviewOpen}
      />

      {/* Hidden file input for image upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* Dialogs */}
      <MoveDialog
        open={moveDialogOpen}
        onOpenChange={setMoveDialogOpen}
        itemId={moveItem?.id ?? null}
        type={moveItem?.type ?? "file"}
      />
      <NewItemDialog
        open={newItemDialogOpen}
        onOpenChange={setNewItemDialogOpen}
        type={newItemType}
        defaultFolderId={newItemFolderId}
      />
      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        itemName={deleteItem?.name || ""}
        itemType={deleteItem?.type || "file"}
        onConfirm={handleDeleteConfirm}
      />
      <ShortcutsDialog
        open={shortcutsDialogOpen}
        onOpenChange={setShortcutsDialogOpen}
      />
      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
        onOpenShortcuts={() => setShortcutsDialogOpen(true)}
        onOpenStats={() => setStatsDialogOpen(true)}
        onToggleFindReplace={() => toggleFindReplace("find")}
        onInsertAtCursor={insertAtCursor}
        onToggleZenMode={toggleZenMode}
        onOpenSnippets={() => setSnippetDialogOpen(true)}
        onOpenSearch={() => setSearchDialogOpen(true)}
        onVersionHistory={handleVersionHistory}
        onGenerateTOC={handleGenerateTOC}
        onExportDialog={() => setExportDialogOpen(true)}
        onInsertEmoji={handleInsertEmoji}
        onToggleWordWrap={() => setWordWrap(!wordWrap)}
        onToggleMinimap={() => setMinimapVisible(!minimapVisible)}
        onToggleHistory={handleToggleHistoryPanel}
      />
      <StatsDialog
        open={statsDialogOpen}
        onOpenChange={setStatsDialogOpen}
      />
      <SnippetDialog
        open={snippetDialogOpen}
        onOpenChange={setSnippetDialogOpen}
        onInsert={handleSnippetInsert}
      />
      <SearchDialog
        open={searchDialogOpen}
        onOpenChange={setSearchDialogOpen}
      />
      <ImageLightbox
        key={lightboxKey}
        images={lightboxImages}
        initialIndex={lightboxIndex}
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
      <VersionHistory
        open={versionHistoryOpen}
        onOpenChange={setVersionHistoryOpen}
      />
      <ExportDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
      />
      <FileTagsDialog
        open={!!fileTagsDialogFileId}
        onOpenChange={(open) => {
          if (!open) setFileTagsDialogFileId(null);
        }}
        fileId={fileTagsDialogFileId}
        fileName={fileTagsDialogFileName}
      />
      <TableWizard
        open={tableWizardOpen}
        onOpenChange={setTableWizardOpen}
        onInsert={handleTableInsert}
        existingTable={existingTableMd}
      />



      {/* Drag & Drop overlay */}
      {isDragging && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm pointer-events-none">
          <div className="flex flex-col items-center gap-3 p-8 border-2 border-dashed border-emerald-500/50 rounded-2xl bg-emerald-500/5">
            <FileTextIcon className="h-12 w-12 text-emerald-500/60" />
            <p className="text-lg font-medium text-emerald-600 dark:text-emerald-400">
              Drop markdown files here
            </p>
            <p className="text-sm text-muted-foreground">
              Supports .md, .markdown, and .txt files
            </p>
          </div>
        </div>
      )}

      {/* Footer - hidden in zen mode */}
      {!zenMode && (
        <footer className="mt-auto px-6 py-2.5 border-t border-border/40 bg-muted/20 dark:text-muted-foreground/70 shrink-0">
          <div className="flex items-center justify-center gap-2 text-[11px]">
            <span className="font-semibold text-foreground/80">墨库 InkVault</span>
            <span className="text-border">&bull;</span>
            <span className="text-muted-foreground/60">Local-first Markdown workspace with smart asset management</span>
          </div>
        </footer>
      )}
    </div>
  );
}
