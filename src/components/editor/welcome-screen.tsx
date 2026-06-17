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
  UploadIcon,
  DownloadIcon,
  Columns2Icon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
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
    { keys: "Ctrl + /", description: "Shortcuts" },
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
      {/* Animated gradient background */}
      <div
        className="absolute inset-0 opacity-[0.07] pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at 20% 50%, oklch(0.55 0.15 155) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, oklch(0.7 0.15 155) 0%, transparent 50%), radial-gradient(ellipse at 40% 80%, oklch(0.6 0.12 155) 0%, transparent 50%)",
          animation: "welcomeGradient 15s ease infinite alternate",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative max-w-lg w-full px-6 py-12"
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
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            Welcome to Ink<span className="text-emerald-500">Vault</span>
          </h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            墨库 InkVault is a local-first Markdown workspace for opening real folders,
            editing notes, and keeping relative assets close to your writing.
          </p>
        </motion.div>

        {/* Quick action cards */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8"
        >
          <Card
            className="cursor-pointer hover:bg-emerald-50 dark:hover:bg-emerald-500/10 hover:border-emerald-400/60 hover:shadow-lg hover:shadow-emerald-500/10 transition-all duration-200 hover:scale-[1.03] active:scale-[0.98] group border border-border/50 hover:-translate-y-0.5"
            onClick={onNewFile}
          >
            <CardContent className="p-4 flex flex-col items-center text-center gap-2">
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center group-hover:bg-emerald-500/25 group-hover:scale-110 transition-all duration-200">
                <FilePlusIcon className="h-5 w-5 text-emerald-500 group-hover:text-emerald-600 transition-colors" />
              </div>
              <span className="text-sm font-medium">New File</span>
              <span className="text-xs text-muted-foreground group-hover:text-foreground/80 transition-colors">Create a markdown file</span>
              <kbd className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded text-muted-foreground mt-0.5">
                Ctrl+N
              </kbd>
            </CardContent>
          </Card>

          <Card
            className="cursor-pointer hover:bg-amber-50 dark:hover:bg-amber-500/10 hover:border-amber-400/60 hover:shadow-lg hover:shadow-amber-500/10 transition-all duration-200 hover:scale-[1.03] active:scale-[0.98] group border border-border/50 hover:-translate-y-0.5"
            onClick={onNewFolder}
          >
            <CardContent className="p-4 flex flex-col items-center text-center gap-2">
              <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center group-hover:bg-amber-500/25 group-hover:scale-110 transition-all duration-200">
                <FolderPlusIcon className="h-5 w-5 text-amber-500 group-hover:text-amber-600 transition-colors" />
              </div>
              <span className="text-sm font-medium">New Folder</span>
              <span className="text-xs text-muted-foreground group-hover:text-foreground/80 transition-colors">Organize your files</span>
              <kbd className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded text-muted-foreground mt-0.5">
                Ctrl+Shift+N
              </kbd>
            </CardContent>
          </Card>

          <Tooltip>
            <TooltipTrigger asChild>
              <Card className="cursor-default group border border-border/50 hover:border-sky-500/40 hover:shadow-md hover:shadow-sky-500/5 hover:-translate-y-0.5 active:scale-[0.97] transition-all duration-200">
                <CardContent className="p-4 flex flex-col items-center text-center gap-2">
                  <div className="h-10 w-10 rounded-lg bg-sky-500/10 flex items-center justify-center group-hover:bg-sky-500/20 group-hover:scale-110 transition-all duration-200">
                    <KeyboardIcon className="h-5 w-5 text-sky-500" />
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
                  <kbd className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded text-muted-foreground mt-0.5">
                    Ctrl+/
                  </kbd>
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

        {/* Getting started steps */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
          className="mb-8"
        >
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Getting Started
          </h2>
          <div className="space-y-2">
            {[
              { icon: <FilePlusIcon className="h-3.5 w-3.5 text-emerald-500" />, text: "Create a new markdown file or import an existing one" },
              { icon: <Columns2Icon className="h-3.5 w-3.5 text-emerald-500" />, text: "Use split view to edit and preview side by side" },
              { icon: <UploadIcon className="h-3.5 w-3.5 text-emerald-500" />, text: "Paste or drop images to auto-upload and link them" },
              { icon: <DownloadIcon className="h-3.5 w-3.5 text-emerald-500" />, text: "Export your work as .md files anytime" },
            ].map((step, i) => (
              <div
                key={i}
                className="flex items-center gap-2.5 text-xs text-muted-foreground px-2 py-2.5 rounded-md hover:bg-muted/50 transition-colors"
              >
                <span className="flex items-center justify-center h-5 w-5 rounded bg-emerald-500/10 shrink-0">
                  {step.icon}
                </span>
                {step.text}
              </div>
            ))}
          </div>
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
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-md hover:bg-accent/80 transition-colors text-left group"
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
