import { create } from "zustand";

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

  // Editor
  activeContent: string;
  savedContent: string;
  isDirty: boolean;
  isLoading: boolean;
  cursorPosition: CursorPosition;
  selectionLength: number;

  // UI
  sidebarOpen: boolean;
  viewMode: ViewMode;

  // Actions
  fetchTree: () => Promise<void>;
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
  setSidebarOpen: (open: boolean) => void;
  setViewMode: (mode: ViewMode) => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  folders: [],
  files: [],
  selectedFileId: null,
  expandedFolders: new Set<string>(),
  activeContent: "",
  savedContent: "",
  isDirty: false,
  isLoading: false,
  cursorPosition: { line: 1, col: 1 },
  selectionLength: 0,
  sidebarOpen: true,
  viewMode: "split",

  fetchTree: async () => {
    try {
      const [foldersRes, filesRes] = await Promise.all([
        fetch("/api/folders"),
        fetch("/api/files"),
      ]);
      const folders = await foldersRes.json();
      const files = await filesRes.json();
      set({ folders, files });
    } catch (error) {
      console.error("Failed to fetch tree:", error);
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

    set({ isLoading: true, selectedFileId: id });
    try {
      const res = await fetch(`/api/files/${id}`);
      const file = await res.json();
      set({
        activeContent: file.content || "",
        savedContent: file.content || "",
        isDirty: false,
        isLoading: false,
      });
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
      set({ isDirty: false, savedContent: activeContent });
      // Refresh file list to update timestamps
      get().fetchTree();
    } catch (error) {
      console.error("Failed to save:", error);
    }
  },

  setActiveContent: (content: string) => {
    const state = get();
    set({
      activeContent: content,
      isDirty: content !== state.savedContent,
    });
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
        get().toggleFolder(parentId);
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
    if (state.selectedFileId === id) {
      set({ selectedFileId: null, activeContent: "", savedContent: "", isDirty: false });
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

    if (state.selectedFileId && isFileInFolder(state.selectedFileId, id)) {
      set({ selectedFileId: null, activeContent: "", savedContent: "", isDirty: false });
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

  setCursorPosition: (pos: CursorPosition) => set({ cursorPosition: pos }),
  setSelectionLength: (len: number) => set({ selectionLength: len }),
  setSidebarOpen: (open: boolean) => set({ sidebarOpen: open }),
  setViewMode: (mode: ViewMode) => set({ viewMode: mode }),
}));

export type { CursorPosition };
