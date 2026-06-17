"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";
import { toast } from "sonner";
import {
  HistoryIcon,
  RotateCcwIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  FileTextIcon,
  ClockIcon,
  TypeIcon,
  HashIcon,
  ArrowLeftRightIcon,
  ZapIcon,
  AlertTriangleIcon,
  ArrowLeftIcon,
  PlusIcon,
  MinusIcon,
  InfoIcon,
  CalendarIcon,
  ChevronRightIcon,
} from "lucide-react";

interface Revision {
  id: string;
  content: string;
  createdAt: string;
}

interface RevisionsResponse {
  data: Revision[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

type TimeFilter = "today" | "week" | "month" | "year" | "all";

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffSec < 10) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatFullDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function getWordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function getContentSizeLabel(chars: number): string {
  if (chars < 500) return `${chars} chars`;
  if (chars < 1000) return `${(chars / 1000).toFixed(1)}K chars`;
  return `${(chars / 1000).toFixed(1)}K chars`;
}

function getLineChangeSummary(
  oldContent: string,
  newContent: string
): { added: number; removed: number } {
  const oldLines = new Set(oldContent.split("\n"));
  const newLines = new Set(newContent.split("\n"));

  let added = 0;
  let removed = 0;
  for (const line of newLines) {
    if (!oldLines.has(line)) added++;
  }
  for (const line of oldLines) {
    if (!newLines.has(line)) removed++;
  }

  return { added, removed };
}

function getSinceDate(filter: TimeFilter): Date | null {
  const now = new Date();
  switch (filter) {
    case "today": {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      return start;
    }
    case "week": {
      const start = new Date(now);
      start.setDate(start.getDate() - start.getDay());
      start.setHours(0, 0, 0, 0);
      return start;
    }
    case "month": {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      return start;
    }
    case "year": {
      const start = new Date(now.getFullYear(), 0, 1);
      return start;
    }
    case "all":
    default:
      return null;
  }
}

const TIME_FILTERS: { key: TimeFilter; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "week", label: "This Week" },
  { key: "month", label: "This Month" },
  { key: "year", label: "This Year" },
  { key: "all", label: "All Time" },
];

function DiffView({
  oldContent,
  newContent,
}: {
  oldContent: string;
  newContent: string;
}) {
  const oldLines = oldContent.split("\n");
  const newLines = newContent.split("\n");
  const maxLen = Math.max(oldLines.length, newLines.length);

  return (
    <div className="font-mono text-xs overflow-auto max-h-64">
      {Array.from({ length: maxLen }).map((_, i) => {
        const oldLine = oldLines[i];
        const newLine = newLines[i];
        const removed = i >= newLines.length;
        const added = i >= oldLines.length;
        const changed = oldLine !== newLine;

        return (
          <div
            key={i}
            className={cn(
              "flex",
              changed && !removed && !added && "bg-amber-500/10",
              added && "bg-emerald-500/10",
              removed && "bg-red-500/10"
            )}
          >
            <span className="w-8 shrink-0 text-right pr-2 text-muted-foreground/50 select-none">
              {i + 1}
            </span>
            <span className="w-5 shrink-0 text-center">
              {removed ? (
                <span className="text-red-500">-</span>
              ) : added ? (
                <span className="text-emerald-500">+</span>
              ) : changed ? (
                <span className="text-amber-500">~</span>
              ) : (
                " "
              )}
            </span>
            <span
              className={cn(
                "flex-1 whitespace-pre-wrap break-all px-1",
                removed && "text-red-500/70 line-through",
                added && "text-emerald-500/70",
                changed && !removed && !added && "text-amber-600 dark:text-amber-400"
              )}
            >
              {removed ? oldLine : newLine || " "}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function VersionHistory({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { selectedFileId, activeContent, setActiveContent } = useEditorStore();
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [previewRevision, setPreviewRevision] = useState<Revision | null>(null);
  const [diffRevision, setDiffRevision] = useState<Revision | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [compareMode, setCompareMode] = useState(false);
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("week");
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const PAGE_LIMIT = 30;

  const fetchRevisions = useCallback(async (
    filter: TimeFilter,
    currentOffset: number = 0,
    append: boolean = false
  ) => {
    if (!selectedFileId) return;
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    try {
      const since = getSinceDate(filter);
      const params = new URLSearchParams();
      if (since) params.set("since", since.toISOString());
      params.set("limit", String(PAGE_LIMIT));
      params.set("offset", String(currentOffset));

      const res = await fetch(`/api/files/${selectedFileId}/revisions?${params}`);
      if (res.ok) {
        const data: RevisionsResponse = await res.json();
        if (append) {
          setRevisions((prev) => [...prev, ...data.data]);
        } else {
          setRevisions(data.data);
        }
        setTotalCount(data.total);
        setHasMore(data.hasMore);
        setOffset(currentOffset);
      }
    } catch (error) {
      console.error("Failed to fetch revisions:", error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [selectedFileId]);

  useEffect(() => {
    if (open) {
      const frame = requestAnimationFrame(() => {
        void fetchRevisions(timeFilter, 0, false);
        setPreviewRevision(null);
        setDiffRevision(null);
        setCompareMode(false);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [open, timeFilter, fetchRevisions]);

  const handleTimeFilterChange = (filter: TimeFilter) => {
    setTimeFilter(filter);
  };

  const handleLoadMore = () => {
    fetchRevisions(timeFilter, offset + PAGE_LIMIT, true);
  };

  // Pre-compute change summaries between consecutive revisions
  const changeSummaries = useMemo(() => {
    const summaries: Record<
      string,
      { added: number; removed: number }
    > = {};
    for (let i = 0; i < revisions.length - 1; i++) {
      const summary = getLineChangeSummary(
        revisions[i + 1].content,
        revisions[i].content
      );
      summaries[revisions[i].id] = summary;
    }
    // Compare last revision with current active content
    if (revisions.length > 0) {
      const summary = getLineChangeSummary(
        revisions[0].content,
        activeContent
      );
      summaries["__current__"] = summary;
    }
    return summaries;
  }, [revisions, activeContent]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleRestore = (revision: Revision) => {
    setActiveContent(revision.content);
    toast.success("Version restored");
    onOpenChange(false);
  };

  const handleRecoverLastVersion = () => {
    if (revisions.length < 2) {
      toast.info("Need at least 2 revisions to recover a previous version");
      return;
    }
    const previousRevision = revisions[1];
    handleRestore(previousRevision);
  };

  const showDiff = (revision: Revision) => {
    setDiffRevision(diffRevision?.id === revision.id ? null : revision);
    setPreviewRevision(null);
  };

  const showCompareWithCurrent = (revision: Revision) => {
    setCompareMode(true);
    setDiffRevision(revision);
    setPreviewRevision(null);
  };

  const getPreviewContent = () => {
    if (previewRevision) return previewRevision.content;
    return activeContent;
  };

  const canRecoverLastVersion = revisions.length >= 2;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[750px] max-h-[85vh] flex flex-col">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <HistoryIcon className="h-5 w-5 text-emerald-500" />
            Version History
            {totalCount > 0 && (
              <Badge
                variant="secondary"
                className="text-[10px] font-normal text-muted-foreground"
              >
                {totalCount} revision{totalCount !== 1 ? "s" : ""}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        {/* Time Filter Tabs */}
        <div className="shrink-0 flex items-center gap-1 px-1 py-1 bg-muted/40 rounded-lg border">
          <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground ml-1.5 shrink-0" />
          {TIME_FILTERS.map((f) => {
            const isActive = timeFilter === f.key;
            return (
              <button
                key={f.key}
                className={cn(
                  "text-xs px-2.5 py-1 rounded-md transition-colors font-medium",
                  isActive
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                )}
                onClick={() => handleTimeFilterChange(f.key)}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Recover Last Version Button */}
        {canRecoverLastVersion && (
          <div className="shrink-0 px-1">
            <Button
              className="w-full h-9 bg-emerald-500 hover:bg-emerald-600 text-white gap-2 font-medium transition-all duration-200"
              onClick={handleRecoverLastVersion}
            >
              <RotateCcwIcon className="h-4 w-4" />
              Recover Last Version
              <span className="text-emerald-100 text-xs font-normal">
                — Restore &quot;{formatDate(revisions[1].createdAt)}&quot;
              </span>
            </Button>
          </div>
        )}

        {!canRecoverLastVersion && revisions.length > 0 && (
          <div className="shrink-0 flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-md px-3 py-2">
            <InfoIcon className="h-3.5 w-3.5 shrink-0" />
            <span>
              Need at least 2 saved versions to recover a previous version.
              Auto-save creates versions when significant changes are detected.
            </span>
          </div>
        )}

        <div className="flex-1 flex gap-4 overflow-hidden mt-1">
          {/* Timeline */}
          <div className="w-72 shrink-0 border-r overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-8 text-muted-foreground text-sm">
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                  Loading revisions...
                </div>
              </div>
            ) : revisions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                <div className="h-12 w-12 rounded-full bg-muted/80 flex items-center justify-center mb-3">
                  <HistoryIcon className="h-6 w-6 text-muted-foreground/40" />
                </div>
                <p className="text-sm font-medium text-muted-foreground">
                  No revisions found
                </p>
                <p className="text-xs text-muted-foreground/60 mt-1.5 max-w-[200px] leading-relaxed">
                  {timeFilter !== "all"
                    ? "No revisions match the selected time filter. Try selecting a different range."
                    : "Save your file to create the first revision. Significant changes are auto-saved as separate versions."}
                </p>
                {timeFilter !== "all" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-3 h-7 text-xs gap-1 text-emerald-500 hover:text-emerald-400"
                    onClick={() => handleTimeFilterChange("all")}
                  >
                    View all revisions
                  </Button>
                )}
              </div>
            ) : (
              <div className="relative py-2">
                {/* Connecting line */}
                <div className="absolute left-[19px] top-8 bottom-4 w-px bg-border" />

                {revisions.map((revision, idx) => {
                  const summary = changeSummaries[revision.id];
                  const isLatest = idx === 0;
                  const isSecondToLatest = idx === 1;
                  const isPreviewing = previewRevision?.id === revision.id;
                  const isDiffing = diffRevision?.id === revision.id;

                  return (
                    <div key={revision.id} className="relative px-4 py-2">
                      {/* Timeline dot */}
                      <div
                        className={cn(
                          "absolute left-[15px] top-4 h-[10px] w-[10px] rounded-full border-2 z-10 transition-colors",
                          isPreviewing
                            ? "bg-emerald-500 border-emerald-500"
                            : isDiffing
                              ? "bg-amber-500 border-amber-500"
                              : isLatest
                                ? "bg-emerald-500/50 border-emerald-500"
                                : "bg-background border-muted-foreground/30"
                        )}
                      />

                      <button
                        className={cn(
                          "w-full text-left rounded-lg p-2 transition-colors",
                          isPreviewing
                            ? "bg-emerald-500/10 ring-1 ring-emerald-500/20"
                            : "hover:bg-accent/50"
                        )}
                        onClick={() => {
                          setPreviewRevision(
                            previewRevision?.id === revision.id
                              ? null
                              : revision
                          );
                          setDiffRevision(null);
                          setCompareMode(false);
                        }}
                      >
                        {/* Time and indicators row */}
                        <div className="flex items-center gap-1.5 text-xs mb-1">
                          <ClockIcon className="h-3 w-3 text-muted-foreground" />
                          <span
                            className={cn(
                              "text-muted-foreground",
                              isLatest && "text-foreground font-medium"
                            )}
                          >
                            {formatDate(revision.createdAt)}
                          </span>
                          {isLatest && (
                            <Badge
                              variant="secondary"
                              className="text-[9px] h-4 px-1 font-medium bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            >
                              Latest
                            </Badge>
                          )}
                          {!isLatest && (
                            <Badge
                              variant="secondary"
                              className="text-[9px] h-4 px-1 font-normal bg-muted text-muted-foreground"
                            >
                              <ZapIcon className="h-2.5 w-2.5 mr-0.5" />
                              snap
                            </Badge>
                          )}
                          {isSecondToLatest && (
                            <Badge
                              variant="secondary"
                              className="text-[9px] h-4 px-1 font-medium bg-amber-500/15 text-amber-600 dark:text-amber-400"
                            >
                              recoverable
                            </Badge>
                          )}
                        </div>

                        {/* Content stats row */}
                        <div className="flex items-center gap-2 text-xs text-muted-foreground/70 mb-1.5">
                          <span className="flex items-center gap-0.5">
                            <TypeIcon className="h-2.5 w-2.5" />
                            {getContentSizeLabel(revision.content.length)}
                          </span>
                          <span className="flex items-center gap-0.5">
                            <HashIcon className="h-2.5 w-2.5" />
                            {getWordCount(revision.content)} words
                          </span>
                          {summary && (
                            <span className="flex items-center gap-1 ml-auto">
                              {summary.added > 0 && (
                                <span className="flex items-center text-emerald-500 text-[10px]">
                                  <PlusIcon className="h-2.5 w-2.5" />
                                  {summary.added}
                                </span>
                              )}
                              {summary.removed > 0 && (
                                <span className="flex items-center text-red-500 text-[10px]">
                                  <MinusIcon className="h-2.5 w-2.5" />
                                  {summary.removed}
                                </span>
                              )}
                            </span>
                          )}
                        </div>

                        {/* Expanded preview snippet */}
                        {expandedIds.has(revision.id) && (
                          <p className="text-xs text-muted-foreground/60 mt-1 line-clamp-3 bg-muted/50 rounded p-1.5">
                            {revision.content.substring(0, 200).trim() ||
                              "(empty)"}
                            {revision.content.length > 200 && "..."}
                          </p>
                        )}

                        {/* Action buttons */}
                        <div className="flex items-center gap-1 mt-1.5">
                          <button
                            className="text-[10px] text-muted-foreground hover:text-foreground flex items-center gap-0.5 px-1 py-0.5 rounded hover:bg-muted/50"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpand(revision.id);
                            }}
                          >
                            {expandedIds.has(revision.id) ? (
                              <ChevronUpIcon className="h-2.5 w-2.5" />
                            ) : (
                              <ChevronDownIcon className="h-2.5 w-2.5" />
                            )}
                            Preview
                          </button>
                          <button
                            className="text-[10px] text-muted-foreground hover:text-foreground flex items-center gap-0.5 px-1 py-0.5 rounded hover:bg-muted/50"
                            onClick={(e) => {
                              e.stopPropagation();
                              showDiff(revision);
                            }}
                          >
                            <ArrowLeftRightIcon className="h-2.5 w-2.5" />
                            Diff
                          </button>
                          <button
                            className="text-[10px] text-muted-foreground hover:text-foreground flex items-center gap-0.5 px-1 py-0.5 rounded hover:bg-muted/50"
                            onClick={(e) => {
                              e.stopPropagation();
                              showCompareWithCurrent(revision);
                            }}
                          >
                            <ArrowLeftIcon className="h-2.5 w-2.5" />
                            Compare
                          </button>
                          <button
                            className="text-[10px] text-emerald-500 hover:text-emerald-400 flex items-center gap-0.5 px-1 py-0.5 rounded hover:bg-emerald-500/10"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRestore(revision);
                            }}
                          >
                            <RotateCcwIcon className="h-2.5 w-2.5" />
                            Restore
                          </button>
                        </div>
                      </button>
                    </div>
                  );
                })}

                {/* Load More Button */}
                {hasMore && (
                  <div className="relative px-4 py-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full h-8 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                    >
                      {loadingMore ? (
                        <>
                          <div className="h-3 w-3 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                          Loading...
                        </>
                      ) : (
                        <>
                          <ChevronRightIcon className="h-3.5 w-3.5" />
                          Load More
                          <span className="text-muted-foreground/50">
                            ({totalCount - offset - PAGE_LIMIT > 0
                              ? Math.min(totalCount - offset - PAGE_LIMIT, PAGE_LIMIT)
                              : 0} remaining)
                          </span>
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Preview / Diff Panel */}
          <div className="flex-1 overflow-hidden flex flex-col min-w-0">
            {diffRevision ? (
              <>
                <div className="flex items-center justify-between px-3 py-2 border-b shrink-0">
                  <span className="text-xs font-medium flex items-center gap-1.5">
                    <ArrowLeftRightIcon className="h-3.5 w-3.5 text-amber-500" />
                    {compareMode
                      ? `Compare: ${formatDate(diffRevision.createdAt)} → Current`
                      : `Diff: ${formatDate(diffRevision.createdAt)} → Next`}
                  </span>
                  {compareMode && changeSummaries["__current__"] && (
                    <div className="flex items-center gap-2 text-[10px]">
                      <span className="flex items-center gap-0.5 text-emerald-500">
                        <PlusIcon className="h-3 w-3" />
                        {changeSummaries["__current__"].added} added
                      </span>
                      <span className="flex items-center gap-0.5 text-red-500">
                        <MinusIcon className="h-3 w-3" />
                        {changeSummaries["__current__"].removed} removed
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex-1 overflow-auto p-3 bg-muted/20">
                  <DiffView
                    oldContent={diffRevision.content}
                    newContent={
                      compareMode ? activeContent : revisions[revisions.findIndex((r) => r.id === diffRevision.id) - 1]?.content || activeContent
                    }
                  />
                </div>
              </>
            ) : previewRevision ? (
              <>
                <div className="flex items-center justify-between px-3 py-2 border-b shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium flex items-center gap-1.5">
                      <FileTextIcon className="h-3.5 w-3.5 text-emerald-500" />
                      {formatDate(previewRevision.createdAt)}
                    </span>
                    <span className="text-[10px] text-muted-foreground/50">
                      {formatFullDate(previewRevision.createdAt)}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs gap-1 text-emerald-500 hover:text-emerald-400"
                    onClick={() => handleRestore(previewRevision)}
                  >
                    <RotateCcwIcon className="h-3 w-3" />
                    Restore
                  </Button>
                </div>
                <ScrollArea className="flex-1">
                  <pre className="text-xs p-3 whitespace-pre-wrap font-mono break-words text-muted-foreground leading-relaxed">
                    {getPreviewContent() || "(empty)"}
                  </pre>
                </ScrollArea>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
                <div className="text-center">
                  <FileTextIcon className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="mb-1">Select a revision to preview</p>
                  <p className="text-xs text-muted-foreground/50">
                    Use the timeline on the left to browse saved versions
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
