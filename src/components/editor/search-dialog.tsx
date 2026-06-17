"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { useEditorStore } from "@/store/editor-store";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SearchIcon, FileTextIcon, Loader2Icon, XIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchResult {
  fileId: string;
  fileName: string;
  folderName: string | null;
  matches: Array<{
    lineNumber: number;
    lineContent: string;
    contextBefore: string[];
    contextAfter: string[];
  }>;
}

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function highlightMatch(text: string, query: string) {
  if (!query) return text;
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, "gi");
  const parts = text.split(regex);
  return parts.map((part, i) =>
    regex.test(part) ? (
      <mark key={i} className="bg-amber-400/40 dark:bg-amber-400/30 rounded px-0.5">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export default function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (open && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      const frame = requestAnimationFrame(() => {
        setQuery("");
        setResults([]);
        setSearched(false);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [open]);

  const doSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }

    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch("/api/search-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: searchQuery }),
      });
      const data = await res.json();
      setResults(data.results || []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleInputChange = useCallback(
    (value: string) => {
      setQuery(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        doSearch(value);
      }, 300);
    },
    [doSearch]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        onOpenChange(false);
      }
    },
    [onOpenChange]
  );

  const handleResultClick = useCallback(
    async (fileId: string) => {
      const store = useEditorStore.getState();
      await store.selectFile(fileId);
      onOpenChange(false);
    },
    [onOpenChange]
  );

  const totalMatches = results.reduce((sum, r) => sum + r.matches.length, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-0">
          <DialogTitle className="flex items-center gap-2">
            <SearchIcon className="h-5 w-5" />
            Search in Files
          </DialogTitle>
          <DialogDescription>
            Search across all markdown file contents.
          </DialogDescription>
        </DialogHeader>

        {/* Search Input */}
        <div className="px-6 pt-4">
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              ref={inputRef}
              placeholder="Search across all files..."
              value={query}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              className="pl-9 pr-9"
            />
            {query && (
              <button
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => {
                  setQuery("");
                  setResults([]);
                  setSearched(false);
                }}
              >
                <XIcon className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto px-6 py-3">
          {loading && (
            <div className="flex items-center justify-center py-8 gap-2 text-muted-foreground text-sm">
              <Loader2Icon className="h-4 w-4 animate-spin" />
              Searching...
            </div>
          )}

          {!loading && searched && results.length === 0 && (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No results found for &quot;{query}&quot;
            </div>
          )}

          {!loading && results.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">
                Found {totalMatches} match{totalMatches !== 1 ? "es" : ""} in {results.length} file{results.length !== 1 ? "s" : ""}
              </p>
              {results.map((result) => (
                <div key={result.fileId} className="border rounded-lg overflow-hidden">
                  {/* File header */}
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 bg-muted/50 hover:bg-muted transition-colors text-left"
                    onClick={() => handleResultClick(result.fileId)}
                  >
                    <FileTextIcon className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span className="font-medium text-sm truncate">{result.fileName}</span>
                    {result.folderName && (
                      <span className="text-xs text-muted-foreground shrink-0">
                        / {result.folderName}
                      </span>
                    )}
                    <span className="ml-auto text-xs text-muted-foreground shrink-0">
                      {result.matches.length} match{result.matches.length !== 1 ? "es" : ""}
                    </span>
                  </button>
                  {/* Matches */}
                  <div className="divide-y">
                    {result.matches.slice(0, 5).map((match, idx) => (
                      <button
                        key={idx}
                        className="w-full text-left px-4 py-1.5 hover:bg-accent/50 transition-colors"
                        onClick={() => handleResultClick(result.fileId)}
                      >
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded font-mono shrink-0">
                            Ln {match.lineNumber}
                          </span>
                        </div>
                        {match.contextBefore.map((line, ci) => (
                          <div key={`before-${ci}`} className="text-xs text-muted-foreground/60 font-mono truncate pl-12">
                            {line || "\u00A0"}
                          </div>
                        ))}
                        <div className="text-xs font-mono truncate pl-12 text-foreground">
                          {highlightMatch(match.lineContent, query)}
                        </div>
                        {match.contextAfter.map((line, ci) => (
                          <div key={`after-${ci}`} className="text-xs text-muted-foreground/60 font-mono truncate pl-12">
                            {line || "\u00A0"}
                          </div>
                        ))}
                      </button>
                    ))}
                    {result.matches.length > 5 && (
                      <div className="px-4 py-1.5 text-xs text-muted-foreground text-center">
                        ...and {result.matches.length - 5} more match{result.matches.length - 5 !== 1 ? "es" : ""}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
