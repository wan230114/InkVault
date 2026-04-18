"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const shortcuts = [
  { keys: "Ctrl+S", description: "Save current file" },
  { keys: "Ctrl+N", description: "Create new file" },
  { keys: "Ctrl+Shift+N", description: "Create new folder" },
  { keys: "Ctrl+B", description: "Toggle bold text" },
  { keys: "Ctrl+I", description: "Toggle italic text" },
  { keys: "Ctrl+P", description: "Toggle view mode (Editor / Split / Preview)" },
  { keys: "Ctrl+K", description: "Open command palette" },
  { keys: "Ctrl+F", description: "Find in file" },
  { keys: "Ctrl+H", description: "Find and replace" },
  { keys: "Ctrl+Shift+F", description: "Search in all files" },
  { keys: "Ctrl+Shift+S", description: "Open snippet templates" },
  { keys: "Ctrl+Shift+Z", description: "Toggle Zen Mode" },
  { keys: "Ctrl+Shift+H", description: "Version history" },
  { keys: "Alt+Z", description: "Toggle word wrap" },
  { keys: "F2", description: "Rename selected file" },
  { keys: "Tab", description: "Insert 2 spaces" },
  { keys: "Ctrl+/", description: "Show keyboard shortcuts" },
  { keys: "Ctrl+Shift+A", description: "AI Writing Assistant" },
  { keys: "Ctrl+Z", description: "Undo file history" },
  { keys: "Ctrl+Shift+Z / Ctrl+Y", description: "Redo file history" },
  { keys: "Drag & Drop", description: "Import .md files from desktop" },
  { keys: "Ctrl+Shift+M", description: "Toggle Typewriter Mode" },
  { keys: "Ctrl+Shift+P", description: "Print Preview" },
  { keys: "Ctrl+E", description: "Insert Emoji" },
  { keys: "Esc", description: "Exit Zen Mode" },
];

export default function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <kbd className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded border">⌨</kbd>
            Keyboard Shortcuts
          </DialogTitle>
          <DialogDescription>
            Quick key combinations to speed up your editing workflow.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-0.5 mt-2 max-h-[60vh] overflow-y-auto">
          {shortcuts.map((shortcut) => (
            <div
              key={shortcut.keys}
              className="flex items-center justify-between py-2.5 px-3 rounded-md hover:bg-muted/60 transition-colors group"
            >
              <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                {shortcut.description}
              </span>
              <kbd className="text-xs font-mono bg-muted border border-border px-2 py-1 rounded shadow-sm min-w-fit">
                {shortcut.keys}
              </kbd>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
