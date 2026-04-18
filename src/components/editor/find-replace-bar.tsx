"use client";

import React, { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { useEditorStore } from "@/store/editor-store";
import { cn } from "@/lib/utils";
import {
  XIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  CaseSensitiveIcon,
  RegexIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface FindReplaceBarProps {
  open: boolean;
  onClose: () => void;
  mode: "find" | "replace";
}

// Helper: escape regex special characters
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default function FindReplaceBar({ open, onClose, mode }: FindReplaceBarProps) {
  const { activeContent, setActiveContent, selectedFileId } = useEditorStore();
  const [findText, setFindText] = useState("");
  const [replaceText, setReplaceText] = useState("");
  const [matchCase, setMatchCase] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [currentMatch, setCurrentMatch] = useState(1);
  const findInputRef = useRef<HTMLInputElement>(null);
  const prevOpenRef = useRef(false);

  // Calculate matches
  const matches = useMemo(() => {
    if (!findText || !selectedFileId) return [];

    const text = activeContent;
    const result: number[] = [];

    try {
      if (useRegex) {
        const flags = matchCase ? "g" : "gi";
        const regex = new RegExp(findText, flags);
        let match;
        while ((match = regex.exec(text)) !== null) {
          result.push(match.index);
          if (match.index === regex.lastIndex) regex.lastIndex++;
        }
      } else {
        const searchFrom = matchCase ? text : text.toLowerCase();
        const searchTerm = matchCase ? findText : findText.toLowerCase();
        let idx = searchFrom.indexOf(searchTerm);
        while (idx !== -1) {
          result.push(idx);
          idx = searchFrom.indexOf(searchTerm, idx + 1);
        }
      }
    } catch {
      // Invalid regex
    }

    return result;
  }, [findText, matchCase, useRegex, activeContent, selectedFileId]);

  // Clamp currentMatch when matches change
  const totalMatches = matches.length;
  const clampedMatch = totalMatches === 0 ? 0 : Math.min(currentMatch, totalMatches);

  // Auto-focus find input when opened, reset when closed
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      // Just opened
      setTimeout(() => findInputRef.current?.focus(), 50);
    }
    prevOpenRef.current = open;
  }, [open]);

  // Navigate matches
  const goToMatch = useCallback(
    (direction: "next" | "prev") => {
      if (matches.length === 0) return;
      let next = clampedMatch;
      if (direction === "next") {
        next = clampedMatch >= matches.length ? 1 : clampedMatch + 1;
      } else {
        next = clampedMatch <= 1 ? matches.length : clampedMatch - 1;
      }
      setCurrentMatch(next);

      // Select the match in textarea
      const textarea = document.querySelector(
        ".editor-textarea textarea"
      ) as HTMLTextAreaElement | null;
      if (textarea) {
        const matchStart = matches[next - 1];
        let matchLength = findText.length;
        if (useRegex) {
          try {
            const flags = matchCase ? "g" : "gi";
            const regex = new RegExp(findText, flags);
            const remaining = activeContent.substring(matchStart);
            const match = remaining.match(regex);
            if (match) matchLength = match[0].length;
          } catch {
            // ignore
          }
        }
        textarea.focus();
        textarea.setSelectionRange(matchStart, matchStart + matchLength);
      }
    },
    [matches, clampedMatch, findText, useRegex, matchCase, activeContent]
  );

  // Handle Enter/Shift+Enter
  const handleFindKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        goToMatch(e.shiftKey ? "prev" : "next");
      } else if (e.key === "Escape") {
        onClose();
      }
    },
    [goToMatch, onClose]
  );

  // Replace current match
  const handleReplace = useCallback(() => {
    if (matches.length === 0 || clampedMatch === 0) return;
    const matchStart = matches[clampedMatch - 1];
    let matchLength = findText.length;

    const text = activeContent;
    if (useRegex) {
      try {
        const flags = matchCase ? "g" : "gi";
        const regex = new RegExp(findText, flags);
        const remaining = text.substring(matchStart);
        const match = remaining.match(regex);
        if (match) {
          matchLength = match[0].length;
        }
      } catch {
        return;
      }
    }

    const newText =
      text.substring(0, matchStart) + replaceText + text.substring(matchStart + matchLength);
    setActiveContent(newText);
  }, [matches, clampedMatch, findText, replaceText, matchCase, useRegex, activeContent, setActiveContent]);

  // Replace all
  const handleReplaceAll = useCallback(() => {
    if (matches.length === 0) return;

    let newText = activeContent;
    try {
      if (useRegex) {
        const flags = matchCase ? "g" : "gi";
        const regex = new RegExp(findText, flags);
        newText = newText.replace(regex, replaceText);
      } else {
        if (matchCase) {
          newText = newText.split(findText).join(replaceText);
        } else {
          const regex = new RegExp(escapeRegex(findText), "gi");
          newText = newText.replace(regex, replaceText);
        }
      }
      setActiveContent(newText);
      setCurrentMatch(1);
    } catch {
      // Invalid regex, do nothing
    }
  }, [matches, findText, replaceText, matchCase, useRegex, activeContent, setActiveContent]);

  if (!open) return null;

  return (
    <div className="flex items-center gap-2 px-3 py-2 border-b bg-muted/30 animate-in slide-in-from-top-2 duration-150">
      {/* Find input */}
      <div className="relative flex-1 max-w-sm">
        <Input
          ref={findInputRef}
          value={findText}
          onChange={(e) => {
            setFindText(e.target.value);
            setCurrentMatch(1);
          }}
          onKeyDown={handleFindKeyDown}
          placeholder="Find..."
          className={cn(
            "h-7 text-xs pr-16",
            totalMatches === 0 && findText.length > 0 && "border-destructive/50"
          )}
        />
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {findText.length > 0 && (
            <span
              className={cn(
                "text-[10px] font-mono px-1.5 py-0.5 rounded",
                totalMatches > 0 ? "text-muted-foreground bg-muted" : "text-destructive bg-destructive/10"
              )}
            >
              {totalMatches > 0 ? `${clampedMatch} of ${totalMatches}` : "No results"}
            </span>
          )}
        </div>
      </div>

      {/* Navigation buttons */}
      <div className="flex items-center">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => goToMatch("prev")}
              disabled={matches.length === 0}
            >
              <ChevronUpIcon className="h-3.5 w-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">Previous (Shift+Enter)</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => goToMatch("next")}
              disabled={matches.length === 0}
            >
              <ChevronDownIcon className="h-3.5 w-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">Next (Enter)</TooltipContent>
        </Tooltip>
      </div>

      {/* Toggle buttons */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "h-7 w-7",
              matchCase && "bg-accent text-accent-foreground"
            )}
            onClick={() => setMatchCase(!matchCase)}
          >
            <CaseSensitiveIcon className="h-3.5 w-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">Match Case</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "h-7 w-7",
              useRegex && "bg-accent text-accent-foreground"
            )}
            onClick={() => setUseRegex(!useRegex)}
          >
            <RegexIcon className="h-3.5 w-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">Use Regex</TooltipContent>
      </Tooltip>

      {/* Replace section */}
      {mode === "replace" && (
        <>
          <div className="w-px h-5 bg-border" />
          <div className="relative flex-1 max-w-sm">
            <Input
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleReplace();
                }
                if (e.key === "Escape") onClose();
              }}
              placeholder="Replace..."
              className="h-7 text-xs"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs px-3"
            onClick={handleReplace}
            disabled={matches.length === 0}
          >
            Replace
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs px-3"
            onClick={handleReplaceAll}
            disabled={matches.length === 0}
          >
            All
          </Button>
        </>
      )}

      {/* Close */}
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        onClick={onClose}
      >
        <XIcon className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
