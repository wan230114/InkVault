import { create } from "zustand";

export interface Notification {
  id: string;
  type: 'save' | 'create' | 'delete' | 'rename' | 'move';
  message: string;
  fileId?: string;
  timestamp: number;
}

export interface HistoryEntry {
  fileId: string;
  content: string;
  timestamp: number;
}

export interface FolderNode {
  id: string;
  name: string;
  parentId: string | null;
  children: FolderNode[];
  createdAt: string;
  updatedAt: string;
}

export interface FileInfo {
  id: string;
  name: string;
  content: string;
  folderId: string | null;
  folder: { id: string; name: string; parentId: string | null } | null;
  attachments: { id: string; fileName: string; filePath: string; fileSize: number; mimeType: string }[];
  createdAt: string;
  updatedAt: string;
}

export type ViewMode = "editor" | "preview" | "split";
export type EditorMode = "rich" | "source";

interface CursorPosition {
  line: number;
  col: number;
}

interface EditorState {
  // File tree
  folders: FolderNode[];
  files: FileInfo[];
  selectedFileId: string | null;
  expandedFolders: Set<string>;
  vaultPath: string | null;
  recentVaultPaths: string[];

  // Editor
  activeContent: string;
  savedContent: string;
  isDirty: boolean;
  isLoading: boolean;
  cursorPosition: CursorPosition;
  selectionLength: number;

  // Tab management
  openFiles: string[];
  unsavedFiles: Set<string>;
  renamingId: string | null;

  // UI
  sidebarOpen: boolean;
  viewMode: ViewMode;
  editorMode: EditorMode;
  syncScroll: boolean;
  tocVisible: boolean;
  zenMode: boolean;
  starredFiles: Set<string>;
  notifications: Notification[];
  wordWrap: boolean;
  minimapVisible: boolean;
  editorTheme: string;
  aiAssistantOpen: boolean;
  fileTags: Record<string, string[]>;
  tableWizardOpen: boolean;
  fileTagsDialogFileId: string | null;
  fileHistory: HistoryEntry[];
  historyIndex: number;
  typewriterMode: boolean;
  mobileActivePanel: 'editor' | 'preview';
  dailyWordGoal: number;

  // Actions
  fetchTree: () => Promise<void>;
  fetchVaults: () => Promise<void>;
  openVault: (path: string | null) => Promise<void>;
  selectFile: (id: string | null) => Promise<void>;
  saveContent: () => Promise<void>;
  setActiveContent: (content: string) => void;
  setCursorPosition: (pos: CursorPosition) => void;
  setSelectionLength: (len: number) => void;
  createFile: (name: string, folderId?: string | null) => Promise<FileInfo | null>;
  createFolder: (name: string, parentId?: string | null) => Promise<FolderNode | null>;
  renameFile: (id: string, name: string) => Promise<void>;
  renameFolder: (id: string, name: string) => Promise<void>;
  deleteFile: (id: string) => Promise<void>;
  deleteFolder: (id: string) => Promise<void>;
  moveFile: (id: string, folderId: string | null) => Promise<void>;
  moveFolder: (id: string, parentId: string | null) => Promise<void>;
  uploadAttachment: (fileId: string, file: File) => Promise<string | null>;
  toggleFolder: (id: string) => void;
  expandFolderPath: (id: string) => void;
  setSidebarOpen: (open: boolean) => void;
  setViewMode: (mode: ViewMode) => void;
  setEditorMode: (mode: EditorMode) => void;
  setSyncScroll: (sync: boolean) => void;
  setTocVisible: (visible: boolean) => void;
  setZenMode: (zen: boolean) => void;
  setTypewriterMode: (enabled: boolean) => void;
  setMobileActivePanel: (panel: 'editor' | 'preview') => void;
  setDailyWordGoal: (goal: number) => void;
  setWordWrap: (wrap: boolean) => void;
  setMinimapVisible: (visible: boolean) => void;
  setEditorTheme: (theme: string) => void;
  setAiAssistantOpen: (open: boolean) => void;
  addFileTag: (fileId: string, tag: string) => void;
  removeFileTag: (fileId: string, tag: string) => void;
  setTableWizardOpen: (open: boolean) => void;
  setFileTagsDialogFileId: (id: string | null) => void;
  pushHistory: (fileId: string, content: string) => void;
  restoreHistory: (index: number) => void;
  undoHistory: () => void;
  redoHistory: () => void;
  toggleStar: (fileId: string) => void;
  isStarred: (fileId: string) => boolean;
  openFile: (id: string) => void;
  closeFile: (id: string) => void;
  closeOtherTabs: (id: string) => void;
  closeAllTabs: () => void;
  startRename: (id: string) => void;
  clearRename: () => void;
  reorderTabs: (fromIndex: number, toIndex: number) => void;
  addNotification: (type: Notification['type'], message: string, fileId?: string) => void;
  clearNotifications: () => void;
}

function findFolderPath(folders: FolderNode[], targetId: string): string[] {
  for (const folder of folders) {
    if (folder.id === targetId) return [folder.id];
    const childPath = findFolderPath(folder.children, targetId);
    if (childPath.length > 0) return [folder.id, ...childPath];
  }
  return [];
}

export const useEditorStore = create<EditorState>((set, get) => ({
  folders: [],
  files: [],
  selectedFileId: null,
  expandedFolders: new Set<string>(),
  vaultPath: null,
  recentVaultPaths: [],
  activeContent: "",
  savedContent: "",
  isDirty: false,
  isLoading: false,
  cursorPosition: { line: 1, col: 1 },
  selectionLength: 0,
  openFiles: [],
  unsavedFiles: new Set<string>(),
  renamingId: null,
  sidebarOpen: true,
  viewMode: "split",
  editorMode: "rich",
  syncScroll: true,
  tocVisible: true,
  zenMode: false,
  typewriterMode: false,
  mobileActivePanel: 'editor' as const,
  dailyWordGoal: typeof window !== 'undefined' ? parseInt(localStorage.getItem('collabmd-word-goal') || '1000', 10) : 1000,
  starredFiles: new Set<string>(JSON.parse(typeof window !== 'undefined' ? localStorage.getItem('collabmd-starred') || '[]' : '[]')),
  notifications: [],
  wordWrap: true,
  minimapVisible: false,
  editorTheme: typeof window !== 'undefined' ? localStorage.getItem('collabmd-theme') || 'default' : 'default',
  aiAssistantOpen: false,
  fileTags: typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('collabmd-tags') || '{}') : {},
  tableWizardOpen: false,
  fileTagsDialogFileId: null,
  fileHistory: [],
  historyIndex: -1,

  fetchTree: async () => {
    try {
      const [foldersRes, filesRes] = await Promise.all([
        fetch("/api/folders"),
        fetch("/api/files"),
      ]);
      if (!foldersRes.ok || !filesRes.ok) {
        throw new Error(
          `Failed to fetch tree: folders ${foldersRes.status}, files ${filesRes.status}`
        );
      }
      const folders = await foldersRes.json();
      const files = await filesRes.json();
      const nextFolders = Array.isArray(folders) ? folders : [];
      const nextFiles = Array.isArray(files) ? files : [];
      set({
        folders: nextFolders,
        files: nextFiles,
      });
    } catch (error) {
      console.error("Failed to fetch tree:", error);
      set({ folders: [], files: [] });
    }
  },

  fetchVaults: async () => {
    try {
      const res = await fetch("/api/vaults");
      if (!res.ok) throw new Error(`Failed to fetch vaults: ${res.status}`);
      const data = await res.json();
      set({
        vaultPath: typeof data.activePath === "string" ? data.activePath : null,
        recentVaultPaths: Array.isArray(data.recentPaths) ? data.recentPaths : [],
      });
    } catch (error) {
      console.error("Failed to fetch vaults:", error);
    }
  },

  openVault: async (vaultPath: string | null) => {
    try {
      const res = await fetch("/api/vaults", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: vaultPath }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to open vault");
      }
      set({
        vaultPath: typeof data.activePath === "string" ? data.activePath : null,
        recentVaultPaths: Array.isArray(data.recentPaths) ? data.recentPaths : [],
        selectedFileId: null,
        openFiles: [],
        activeContent: "",
        savedContent: "",
        isDirty: false,
        unsavedFiles: new Set<string>(),
        expandedFolders: new Set<string>(),
      });
      await get().fetchTree();
    } catch (error) {
      console.error("Failed to open vault:", error);
      throw error;
    }
  },

  selectFile: async (id: string | null) => {
    const state = get();
    // Save current file before switching
    if (state.isDirty && state.selectedFileId && state.activeContent !== state.savedContent) {
      await state.saveContent();
    }

    if (!id) {
      set({ selectedFileId: null, activeContent: "", savedContent: "", isDirty: false });
      return;
    }

    // Add to openFiles if not already there, reorder to end
    const openFiles = [...state.openFiles.filter((fId) => fId !== id), id];
    set({ isLoading: true, selectedFileId: id, openFiles });
    try {
      const res = await fetch(`/api/files/${id}`);
      const file = await res.json();
      set({
        activeContent: file.content || "",
        savedContent: file.content || "",
        isDirty: false,
        isLoading: false,
      });
      // Remove from unsaved since we just loaded
      const unsavedFiles = new Set(state.unsavedFiles);
      unsavedFiles.delete(id);
      set({ unsavedFiles });
    } catch (error) {
      console.error("Failed to select file:", error);
      set({ isLoading: false });
    }
  },

  saveContent: async () => {
    const { selectedFileId, activeContent, savedContent } = get();
    if (!selectedFileId || activeContent === savedContent) return;

    try {
      await fetch(`/api/files/${selectedFileId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: activeContent }),
      });
      // Create a revision snapshot (fire-and-forget)
      fetch(`/api/files/${selectedFileId}/revisions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: activeContent }),
      }).catch(() => {/* ignore revision failures */});
      set({ isDirty: false, savedContent: activeContent });
      // Remove from unsaved set
      const unsavedFiles = new Set(get().unsavedFiles);
      unsavedFiles.delete(selectedFileId);
      set({ unsavedFiles });
      // Push to file history on save
      get().pushHistory(selectedFileId, activeContent);
      // Refresh file list to update timestamps
      get().fetchTree();
    } catch (error) {
      console.error("Failed to save:", error);
    }
  },

  setActiveContent: (content: string) => {
    const state = get();
    const isDirty = content !== state.savedContent;
    set({
      activeContent: content,
      isDirty,
    });
    // Track unsaved files per tab
    if (state.selectedFileId) {
      const unsavedFiles = new Set(state.unsavedFiles);
      if (isDirty) {
        unsavedFiles.add(state.selectedFileId);
      } else {
        unsavedFiles.delete(state.selectedFileId);
      }
      set({ unsavedFiles });
    }
  },

  createFile: async (name: string, folderId?: string | null) => {
    try {
      const res = await fetch("/api/files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, folderId: folderId || null }),
      });
      const file = await res.json();
      await get().fetchTree();
      await get().selectFile(file.id);
      return file;
    } catch (error) {
      console.error("Failed to create file:", error);
      return null;
    }
  },

  createFolder: async (name: string, parentId?: string | null) => {
    try {
      const res = await fetch("/api/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, parentId: parentId || null }),
      });
      const folder = await res.json();
      await get().fetchTree();
      // Expand the parent folder
      if (parentId) {
        get().expandFolderPath(parentId);
      }
      return folder;
    } catch (error) {
      console.error("Failed to create folder:", error);
      return null;
    }
  },

  renameFile: async (id: string, name: string) => {
    try {
      await fetch(`/api/files/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      await get().fetchTree();
    } catch (error) {
      console.error("Failed to rename file:", error);
    }
  },

  renameFolder: async (id: string, name: string) => {
    try {
      await fetch(`/api/folders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      await get().fetchTree();
    } catch (error) {
      console.error("Failed to rename folder:", error);
    }
  },

  deleteFile: async (id: string) => {
    const state = get();
    // Remove from openFiles
    const openFiles = state.openFiles.filter((fId) => fId !== id);
    const unsavedFiles = new Set(state.unsavedFiles);
    unsavedFiles.delete(id);

    if (state.selectedFileId === id) {
      // Switch to adjacent tab
      const currentIdx = state.openFiles.indexOf(id);
      let nextFileId: string | null = null;
      if (openFiles.length > 0) {
        const nextIdx = Math.min(currentIdx, openFiles.length - 1);
        nextFileId = openFiles[nextIdx];
      }
      set({
        selectedFileId: nextFileId,
        openFiles,
        unsavedFiles,
        activeContent: "",
        savedContent: "",
        isDirty: false,
      });
      if (nextFileId) {
        await get().selectFile(nextFileId);
      }
    } else {
      set({ openFiles, unsavedFiles });
    }

    try {
      await fetch(`/api/files/${id}`, { method: "DELETE" });
      await get().fetchTree();
    } catch (error) {
      console.error("Failed to delete file:", error);
    }
  },

  deleteFolder: async (id: string) => {
    const state = get();
    // Check if selected file is in this folder
    const isFileInFolder = (fileId: string, folderId: string): boolean => {
      const file = state.files.find((f) => f.id === fileId);
      if (!file) return false;
      let checkId = file.folderId;
      while (checkId) {
        if (checkId === folderId) return true;
        const folder = state.folders.find((f) => f.id === checkId);
        checkId = folder?.parentId || null;
      }
      return false;
    };

    // Remove all files in this folder from openFiles
    const filesInFolder = state.files.filter((f) => isFileInFolder(f.id, id));
    const folderFileIds = new Set(filesInFolder.map((f) => f.id));
    const openFiles = state.openFiles.filter((fId) => !folderFileIds.has(fId));
    const unsavedFiles = new Set(state.unsavedFiles);
    folderFileIds.forEach((fid) => unsavedFiles.delete(fid));

    if (state.selectedFileId && isFileInFolder(state.selectedFileId, id)) {
      const currentIdx = state.openFiles.indexOf(state.selectedFileId);
      let nextFileId: string | null = null;
      if (openFiles.length > 0) {
        const nextIdx = Math.min(currentIdx, openFiles.length - 1);
        nextFileId = openFiles[nextIdx];
      }
      set({
        selectedFileId: nextFileId,
        openFiles,
        unsavedFiles,
        activeContent: "",
        savedContent: "",
        isDirty: false,
      });
      if (nextFileId) {
        await get().selectFile(nextFileId);
      }
    } else {
      set({ openFiles, unsavedFiles });
    }

    try {
      await fetch(`/api/folders/${id}`, { method: "DELETE" });
      await get().fetchTree();
    } catch (error) {
      console.error("Failed to delete folder:", error);
    }
  },

  moveFile: async (id: string, folderId: string | null) => {
    try {
      await fetch(`/api/files/${id}/move`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folderId }),
      });
      // If this was the selected file, reload it
      const state = get();
      if (state.selectedFileId === id) {
        await get().selectFile(id);
      }
      await get().fetchTree();
    } catch (error) {
      console.error("Failed to move file:", error);
    }
  },

  moveFolder: async (id: string, parentId: string | null) => {
    try {
      await fetch(`/api/folders/${id}/move`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parentId }),
      });
      // Reload selected file if it was affected
      const state = get();
      if (state.selectedFileId) {
        await get().selectFile(state.selectedFileId);
      }
      await get().fetchTree();
    } catch (error) {
      console.error("Failed to move folder:", error);
    }
  },

  uploadAttachment: async (fileId: string, file: File) => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("fileId", fileId);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
        await get().fetchTree();
        return data.mdLink;
      }
      return null;
    } catch (error) {
      console.error("Failed to upload attachment:", error);
      return null;
    }
  },

  toggleFolder: (id: string) => {
    const state = get();
    const newExpanded = new Set(state.expandedFolders);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    set({ expandedFolders: newExpanded });
  },

  expandFolderPath: (id: string) => {
    const state = get();
    const path = findFolderPath(state.folders, id);
    const expandedFolders = new Set(state.expandedFolders);
    path.forEach((folderId) => expandedFolders.add(folderId));
    set({ expandedFolders });
  },

  setCursorPosition: (pos: CursorPosition) => set({ cursorPosition: pos }),
  setSelectionLength: (len: number) => set({ selectionLength: len }),
  setSidebarOpen: (open: boolean) => set({ sidebarOpen: open }),
  setViewMode: (mode: ViewMode) => set({ viewMode: mode }),
  setEditorMode: (mode: EditorMode) => {
    set({ editorMode: mode });
    if (typeof window !== 'undefined') {
      localStorage.setItem('collabmd-editor-mode', mode);
    }
  },
  setSyncScroll: (sync: boolean) => set({ syncScroll: sync }),
  setTocVisible: (visible: boolean) => set({ tocVisible: visible }),
  setZenMode: (zen: boolean) => set({ zenMode: zen }),
  setTypewriterMode: (enabled: boolean) => set({ typewriterMode: enabled }),
  setMobileActivePanel: (panel: 'editor' | 'preview') => set({ mobileActivePanel: panel }),
  setDailyWordGoal: (goal: number) => {
    set({ dailyWordGoal: goal });
    if (typeof window !== 'undefined') {
      localStorage.setItem('collabmd-word-goal', String(goal));
    }
  },
  setWordWrap: (wrap: boolean) => set({ wordWrap: wrap }),
  setMinimapVisible: (visible: boolean) => set({ minimapVisible: visible }),
  setEditorTheme: (theme: string) => {
    set({ editorTheme: theme });
    if (typeof window !== 'undefined') {
      localStorage.setItem('collabmd-theme', theme);
    }
  },
  setAiAssistantOpen: (open: boolean) => set({ aiAssistantOpen: open }),
  addFileTag: (fileId: string, tag: string) => {
    const state = get();
    const fileTags = { ...state.fileTags };
    const currentTags = fileTags[fileId] || [];
    if (currentTags.length >= 5) return;
    if (currentTags.includes(tag)) return;
    fileTags[fileId] = [...currentTags, tag];
    set({ fileTags });
    if (typeof window !== 'undefined') {
      localStorage.setItem('collabmd-tags', JSON.stringify(fileTags));
    }
  },
  removeFileTag: (fileId: string, tag: string) => {
    const state = get();
    const fileTags = { ...state.fileTags };
    const currentTags = fileTags[fileId] || [];
    fileTags[fileId] = currentTags.filter((t) => t !== tag);
    if (fileTags[fileId].length === 0) {
      delete fileTags[fileId];
    }
    set({ fileTags });
    if (typeof window !== 'undefined') {
      localStorage.setItem('collabmd-tags', JSON.stringify(fileTags));
    }
  },
  setTableWizardOpen: (open: boolean) => set({ tableWizardOpen: open }),
  setFileTagsDialogFileId: (id: string | null) => set({ fileTagsDialogFileId: id }),
  pushHistory: (fileId: string, content: string) => {
    const state = get();
    // Remove any entries after current index (discard redo stack)
    const truncated = state.fileHistory.slice(0, state.historyIndex + 1);
    // Add new entry
    const newEntry: HistoryEntry = { fileId, content, timestamp: Date.now() };
    const updated = [...truncated, newEntry];
    // Keep max 50 entries (FIFO)
    if (updated.length > 50) {
      updated.splice(0, updated.length - 50);
    }
    set({ fileHistory: updated, historyIndex: updated.length - 1 });
  },
  restoreHistory: (index: number) => {
    const state = get();
    const entry = state.fileHistory[index];
    if (entry && entry.fileId === state.selectedFileId) {
      set({ activeContent: entry.content, historyIndex: index });
    }
  },
  undoHistory: () => {
    const state = get();
    if (state.historyIndex > 0) {
      const prevEntry = state.fileHistory[state.historyIndex - 1];
      if (prevEntry && prevEntry.fileId === state.selectedFileId) {
        set({ activeContent: prevEntry.content, historyIndex: state.historyIndex - 1 });
      }
    }
  },
  redoHistory: () => {
    const state = get();
    if (state.historyIndex < state.fileHistory.length - 1) {
      const nextEntry = state.fileHistory[state.historyIndex + 1];
      if (nextEntry && nextEntry.fileId === state.selectedFileId) {
        set({ activeContent: nextEntry.content, historyIndex: state.historyIndex + 1 });
      }
    }
  },
  toggleStar: (fileId: string) => {
    const state = get();
    const starredFiles = new Set(state.starredFiles);
    if (starredFiles.has(fileId)) {
      starredFiles.delete(fileId);
    } else {
      starredFiles.add(fileId);
    }
    set({ starredFiles });
    if (typeof window !== 'undefined') {
      localStorage.setItem('collabmd-starred', JSON.stringify([...starredFiles]));
    }
  },
  isStarred: (fileId: string) => {
    return get().starredFiles.has(fileId);
  },

  openFile: (id: string) => {
    const state = get();
    const openFiles = [...state.openFiles.filter((fId) => fId !== id), id];
    set({ openFiles });
  },

  closeFile: (id: string) => {
    const state = get();
    const openFiles = state.openFiles.filter((fId) => fId !== id);
    const unsavedFiles = new Set(state.unsavedFiles);
    unsavedFiles.delete(id);

    if (state.selectedFileId === id) {
      const currentIdx = state.openFiles.indexOf(id);
      let nextFileId: string | null = null;
      if (openFiles.length > 0) {
        const nextIdx = Math.min(currentIdx, openFiles.length - 1);
        nextFileId = openFiles[nextIdx];
      }
      set({ openFiles, unsavedFiles });
      if (nextFileId) {
        get().selectFile(nextFileId);
      } else {
        set({
          selectedFileId: null,
          activeContent: "",
          savedContent: "",
          isDirty: false,
        });
      }
    } else {
      set({ openFiles, unsavedFiles });
    }
  },

  closeOtherTabs: (id: string) => {
    const state = get();
    const openFiles = [id];
    const unsavedFiles = new Set(state.unsavedFiles);
    // Keep unsaved state only for the remaining tab
    if (!state.isDirty || state.selectedFileId !== id) {
      unsavedFiles.delete(id);
    }
    set({ openFiles, unsavedFiles });
    if (state.selectedFileId !== id) {
      get().selectFile(id);
    }
  },

  closeAllTabs: () => {
    set({
      openFiles: [],
      unsavedFiles: new Set<string>(),
      selectedFileId: null,
      activeContent: "",
      savedContent: "",
      isDirty: false,
    });
  },

  startRename: (id: string) => {
    set({ renamingId: id });
  },

  clearRename: () => {
    set({ renamingId: null });
  },

  reorderTabs: (fromIndex: number, toIndex: number) => {
    const state = get();
    const newOpenFiles = [...state.openFiles];
    const [moved] = newOpenFiles.splice(fromIndex, 1);
    newOpenFiles.splice(toIndex, 0, moved);
    set({ openFiles: newOpenFiles });
  },

  addNotification: (type: Notification['type'], message: string, fileId?: string) => {
    const state = get();
    const notification: Notification = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      message,
      fileId,
      timestamp: Date.now(),
    };
    set({ notifications: [notification, ...state.notifications].slice(0, 20) });
  },

  clearNotifications: () => {
    set({ notifications: [] });
  },
}));

export type { CursorPosition };
