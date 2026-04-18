"use client";

import React, { useCallback, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
} from "@/components/ui/context-menu";
import {
  CopyIcon,
  ExternalLinkIcon,
  LinkIcon,
  CodeIcon,
  ImageIcon,
  TableIcon,
  TypeIcon,
  SearchIcon,
} from "lucide-react";
import { toast } from "sonner";

interface PreviewContextMenuProps {
  children: React.ReactNode;
  onSearchInFiles?: () => void;
}

function copyToClipboard(text: string, label: string) {
  navigator.clipboard.writeText(text).then(() => {
    toast.success(`Copied ${label}`);
  }).catch(() => {
    toast.error("Failed to copy");
  });
}

export default function PreviewContextMenu({ children, onSearchInFiles }: PreviewContextMenuProps) {
  const [contextTarget, setContextTarget] = useState<{
    type: string;
    data: Record<string, string>;
  } | null>(null);

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      const target = e.target as HTMLElement;

      // Determine what was clicked
      const heading = target.closest("h1, h2, h3, h4, h5, h6");
      const link = target.closest("a[href]");
      const codeBlock = target.closest("pre");
      const img = target.closest("img");
      const table = target.closest("table");
      const selection = window.getSelection()?.toString() || "";

      const newTarget: { type: string; data: Record<string, string> } = { type: "text", data: {} };

      if (heading) {
        newTarget.type = "heading";
        newTarget.data.text = heading.textContent || "";
        newTarget.data.id = heading.id || "";
      } else if (link) {
        newTarget.type = "link";
        newTarget.data.href = (link as HTMLAnchorElement).href || "";
        newTarget.data.text = link.textContent || "";
      } else if (codeBlock) {
        newTarget.type = "code";
        newTarget.data.code = codeBlock.textContent || "";
        const langMatch = codeBlock.querySelector('[class*="language-"]');
        newTarget.data.language = langMatch?.className?.replace(/.*language-/, "").trim() || "text";
      } else if (img) {
        newTarget.type = "image";
        newTarget.data.src = (img as HTMLImageElement).src || "";
        newTarget.data.alt = (img as HTMLImageElement).alt || "";
      } else if (table) {
        newTarget.type = "table";
        newTarget.data.html = table.outerHTML;
        newTarget.data.markdown = htmlTableToMarkdown(table);
        newTarget.data.csv = htmlTableToCsv(table);
      }

      if (selection) {
        newTarget.data.selection = selection;
      }

      setContextTarget(newTarget);
    },
    []
  );

  const handleCopyHeadingText = useCallback(() => {
    if (contextTarget?.data.text) {
      copyToClipboard(contextTarget.data.text, "heading text");
    }
  }, [contextTarget]);

  const handleCopyHeadingLink = useCallback(() => {
    if (contextTarget?.data.id) {
      const url = `${window.location.origin}${window.location.pathname}#${contextTarget.data.id}`;
      copyToClipboard(url, "heading link");
    }
  }, [contextTarget]);

  const handleCopyLinkUrl = useCallback(() => {
    if (contextTarget?.data.href) {
      copyToClipboard(contextTarget.data.href, "link URL");
    }
  }, [contextTarget]);

  const handleOpenLinkNewTab = useCallback(() => {
    if (contextTarget?.data.href) {
      window.open(contextTarget.data.href, "_blank", "noopener,noreferrer");
    }
  }, [contextTarget]);

  const handleCopyCode = useCallback(() => {
    if (contextTarget?.data.code) {
      copyToClipboard(contextTarget.data.code, "code");
    }
  }, [contextTarget]);

  const handleCopyCodeWithSyntax = useCallback(() => {
    if (contextTarget?.data.code) {
      const lang = contextTarget.data.language || "text";
      copyToClipboard(`\`\`\`${lang}\n${contextTarget.data.code}\n\`\`\``, "code with syntax");
    }
  }, [contextTarget]);

  const handleCopyImageUrl = useCallback(() => {
    if (contextTarget?.data.src) {
      copyToClipboard(contextTarget.data.src, "image URL");
    }
  }, [contextTarget]);

  const handleCopyAsCsv = useCallback(() => {
    if (contextTarget?.data.csv) {
      copyToClipboard(contextTarget.data.csv, "table as CSV");
    }
  }, [contextTarget]);

  const handleCopyAsMarkdown = useCallback(() => {
    if (contextTarget?.data.markdown) {
      copyToClipboard(contextTarget.data.markdown, "table as Markdown");
    }
  }, [contextTarget]);

  const handleCopySelection = useCallback(() => {
    const selection = contextTarget?.data.selection || window.getSelection()?.toString() || "";
    if (selection) {
      copyToClipboard(selection, "selection");
    }
  }, [contextTarget]);

  const handleSearchInFiles = useCallback(() => {
    const selection = contextTarget?.data.selection || window.getSelection()?.toString() || "";
    if (selection && onSearchInFiles) {
      onSearchInFiles();
    }
  }, [contextTarget, onSearchInFiles]);

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className="markdown-preview-context h-full" onClick={handleContextMenu as any}>
          {children}
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-56">
        {/* Heading options */}
        {contextTarget?.type === "heading" && (
          <>
            <ContextMenuItem onClick={handleCopyHeadingText}>
              <TypeIcon className="mr-2 h-4 w-4" />
              Copy heading text
            </ContextMenuItem>
            <ContextMenuItem onClick={handleCopyHeadingLink}>
              <LinkIcon className="mr-2 h-4 w-4" />
              Copy link to heading
            </ContextMenuItem>
            <ContextMenuSeparator />
          </>
        )}

        {/* Link options */}
        {contextTarget?.type === "link" && (
          <>
            <ContextMenuItem onClick={handleCopyLinkUrl}>
              <LinkIcon className="mr-2 h-4 w-4" />
              Copy link URL
            </ContextMenuItem>
            <ContextMenuItem onClick={handleOpenLinkNewTab}>
              <ExternalLinkIcon className="mr-2 h-4 w-4" />
              Open in new tab
            </ContextMenuItem>
            <ContextMenuSeparator />
          </>
        )}

        {/* Code block options */}
        {contextTarget?.type === "code" && (
          <>
            <ContextMenuItem onClick={handleCopyCode}>
              <CopyIcon className="mr-2 h-4 w-4" />
              Copy code
            </ContextMenuItem>
            <ContextMenuItem onClick={handleCopyCodeWithSyntax}>
              <CodeIcon className="mr-2 h-4 w-4" />
              Copy with syntax
            </ContextMenuItem>
            <ContextMenuSeparator />
          </>
        )}

        {/* Image options */}
        {contextTarget?.type === "image" && (
          <>
            <ContextMenuItem onClick={handleCopyImageUrl}>
              <ImageIcon className="mr-2 h-4 w-4" />
              Copy image URL
            </ContextMenuItem>
            <ContextMenuSeparator />
          </>
        )}

        {/* Table options */}
        {contextTarget?.type === "table" && (
          <>
            <ContextMenuSub>
              <ContextMenuSubTrigger>
                <TableIcon className="mr-2 h-4 w-4" />
                Copy table as...
              </ContextMenuSubTrigger>
              <ContextMenuSubContent>
                <ContextMenuItem onClick={handleCopyAsCsv}>
                  <CopyIcon className="mr-2 h-4 w-4" />
                  CSV
                </ContextMenuItem>
                <ContextMenuItem onClick={handleCopyAsMarkdown}>
                  <CopyIcon className="mr-2 h-4 w-4" />
                  Markdown
                </ContextMenuItem>
              </ContextMenuSubContent>
            </ContextMenuSub>
            <ContextMenuSeparator />
          </>
        )}

        {/* Generic options (always available) */}
        <ContextMenuItem onClick={handleCopySelection} disabled={!contextTarget?.data.selection}>
          <CopyIcon className="mr-2 h-4 w-4" />
          Copy selection
        </ContextMenuItem>
        <ContextMenuItem onClick={handleSearchInFiles} disabled={!contextTarget?.data.selection}>
          <SearchIcon className="mr-2 h-4 w-4" />
          Search in files
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

// Helper: Convert HTML table to Markdown
function htmlTableToMarkdown(table: HTMLElement): string {
  const rows = table.querySelectorAll("tr");
  const mdRows: string[] = [];

  rows.forEach((row, idx) => {
    const cells = row.querySelectorAll("th, td");
    const cellTexts = Array.from(cells).map((cell) => cell.textContent?.trim() || "");
    mdRows.push(`| ${cellTexts.join(" | ")} |`);

    // Add separator after header row
    if (idx === 0 && row.querySelector("th")) {
      mdRows.push(`| ${cellTexts.map(() => "---").join(" | ")} |`);
    }
  });

  return mdRows.join("\n");
}

// Helper: Convert HTML table to CSV
function htmlTableToCsv(table: HTMLElement): string {
  const rows = table.querySelectorAll("tr");
  const csvRows: string[] = [];

  rows.forEach((row) => {
    const cells = row.querySelectorAll("th, td");
    const cellTexts = Array.from(cells).map((cell) => {
      const text = cell.textContent?.trim() || "";
      // Escape quotes and wrap in quotes if contains comma/newline/quote
      if (text.includes('"') || text.includes(",") || text.includes("\n")) {
        return `"${text.replace(/"/g, '""')}"`;
      }
      return text;
    });
    csvRows.push(cellTexts.join(","));
  });

  return csvRows.join("\n");
}
