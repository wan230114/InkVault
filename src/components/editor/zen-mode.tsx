"use client";

import React, { useCallback } from "react";
import { useEditorStore } from "@/store/editor-store";
import {
  ArrowLeftIcon,
  BoldIcon,
  ItalicIcon,
  Heading2Icon,
  LinkIcon,
  ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";

interface ZenModeToolbarProps {
  onInsertAtCursor: (text: string, cursorOffset?: number) => void;
  onRequestImageUpload: () => void;
  onExit: () => void;
}

export default function ZenModeToolbar({
  onInsertAtCursor,
  onRequestImageUpload,
  onExit,
}: ZenModeToolbarProps) {
  const { zenMode } = useEditorStore();

  const insert = useCallback(
    (text: string, cursorOffset?: number) => {
      onInsertAtCursor(text, cursorOffset);
    },
    [onInsertAtCursor]
  );

  if (!zenMode) return null;

  return (
    <>
      {/* Vignette overlay */}
      <div className="zen-vignette pointer-events-none fixed inset-0 z-40" />

      {/* Floating toolbar */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50">
        <div className="flex items-center gap-1 px-2 py-1.5 rounded-xl bg-background/80 backdrop-blur-xl border shadow-lg">
          {/* Exit Zen */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 gap-1.5 text-muted-foreground hover:text-foreground"
                onClick={onExit}
              >
                <ArrowLeftIcon className="h-4 w-4" />
                <span className="text-xs">Exit</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              Exit Zen Mode
              <kbd className="ml-2 text-[10px] font-mono bg-muted px-1 py-0.5 rounded">
                Esc
              </kbd>
            </TooltipContent>
          </Tooltip>

          <Separator orientation="vertical" className="h-5 mx-1" />

          {/* Bold */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => insert("**bold**", 2)}
              >
                <BoldIcon className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">Bold</TooltipContent>
          </Tooltip>

          {/* Italic */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => insert("*italic*", 1)}
              >
                <ItalicIcon className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">Italic</TooltipContent>
          </Tooltip>

          {/* Heading */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => insert("## Heading\n", 3)}
              >
                <Heading2Icon className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">Heading</TooltipContent>
          </Tooltip>

          {/* Link */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => insert("[link text](url)", 1)}
              >
                <LinkIcon className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">Link</TooltipContent>
          </Tooltip>

          {/* Image */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={onRequestImageUpload}
              >
                <ImageIcon className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">Image</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </>
  );
}
