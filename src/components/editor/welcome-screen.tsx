"use client";

import React from "react";
import { motion } from "framer-motion";
import { useEditorStore } from "@/store/editor-store";
import {
  PenLineIcon,
  FilePlusIcon,
  FolderPlusIcon,
  KeyboardIcon,
  FileTextIcon,
  ClockIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface WelcomeScreenProps {
  onNewFile: () => void;
  onNewFolder: () => void;
}

export default function WelcomeScreen({ onNewFile, onNewFolder }: WelcomeScreenProps) {
  const { files, selectFile } = useEditorStore();

  // Get last 5 modified files
  const recentFiles = React.useMemo(() => {
    return [...files]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5);
  }, [files]);

  const shortcuts = [
    { keys: "Ctrl + S", description: "Save" },
    { keys: "Ctrl + B", description: "Bold" },
    { keys: "Ctrl + I", description: "Italic" },
    { keys: "Ctrl + N", description: "New File" },
    { keys: "Ctrl + P", description: "Toggle View" },
    { keys: "Tab", description: "Insert Indent" },
  ];

  const formatRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="flex items-center justify-center h-full overflow-y-auto bg-background">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="max-w-lg w-full px-6 py-12"
      >
        {/* Logo and heading */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-emerald-500/10 mb-4">
            <PenLineIcon className="h-8 w-8 text-emerald-500" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight mb-2">
            Welcome to Collab<span className="text-emerald-500">MD</span>
          </h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            A powerful online markdown editor with smart attachment management.
            Create, edit, and organize your markdown files with ease.
          </p>
        </motion.div>

        {/* Quick action cards */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8"
        >
          <Card
            className="cursor-pointer hover:bg-accent/50 hover:border-emerald-500/30 transition-colors group"
            onClick={onNewFile}
          >
            <CardContent className="p-4 flex flex-col items-center text-center gap-2">
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center group-hover:bg-emerald-500/20 transition-colors">
                <FilePlusIcon className="h-5 w-5 text-emerald-500" />
              </div>
              <span className="text-sm font-medium">New File</span>
              <span className="text-xs text-muted-foreground">Create a markdown file</span>
            </CardContent>
          </Card>

          <Card
            className="cursor-pointer hover:bg-accent/50 hover:border-amber-500/30 transition-colors group"
            onClick={onNewFolder}
          >
            <CardContent className="p-4 flex flex-col items-center text-center gap-2">
              <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center group-hover:bg-amber-500/20 transition-colors">
                <FolderPlusIcon className="h-5 w-5 text-amber-500" />
              </div>
              <span className="text-sm font-medium">New Folder</span>
              <span className="text-xs text-muted-foreground">Organize your files</span>
            </CardContent>
          </Card>

          <Tooltip>
            <TooltipTrigger asChild>
              <Card className="cursor-default group">
                <CardContent className="p-4 flex flex-col items-center text-center gap-2">
                  <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center group-hover:bg-accent transition-colors">
                    <KeyboardIcon className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <span className="text-sm font-medium">Shortcuts</span>
                  <div className="flex flex-wrap gap-1 justify-center mt-0.5">
                    {shortcuts.slice(0, 3).map((s) => (
                      <span
                        key={s.keys}
                        className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded text-muted-foreground"
                      >
                        {s.keys}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs p-3">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold mb-2">Keyboard Shortcuts</p>
                {shortcuts.map((s) => (
                  <div key={s.keys} className="flex justify-between gap-4 text-xs">
                    <span className="text-muted-foreground">{s.description}</span>
                    <kbd className="font-mono bg-muted px-1.5 py-0.5 rounded">{s.keys}</kbd>
                  </div>
                ))}
              </div>
            </TooltipContent>
          </Tooltip>
        </motion.div>

        {/* Recent files */}
        {recentFiles.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
          >
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Recent Files
            </h2>
            <div className="space-y-1">
              {recentFiles.map((file) => (
                <button
                  key={file.id}
                  onClick={() => selectFile(file.id)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-md hover:bg-accent/50 transition-colors text-left group"
                >
                  <FileTextIcon className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span className="text-sm font-medium truncate flex-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    {file.name}
                  </span>
                  <span className="text-xs text-muted-foreground flex items-center gap-1 shrink-0">
                    <ClockIcon className="h-3 w-3" />
                    {formatRelativeTime(file.updatedAt)}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
