"use client";

import React, { useState, useMemo, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";
import { toast } from "sonner";
import {
  DownloadIcon,
  CopyIcon,
  CheckIcon,
  FileTextIcon,
  CodeIcon,
  FileIcon,
  EyeIcon,
  PrinterIcon,
} from "lucide-react";

type ExportFormat = "markdown" | "html" | "plaintext";

function stripMarkdown(content: string): string {
  return content
    .replace(/#{1,6}\s+(.+)$/gm, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/~~(.+?)~~/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/```[\s\S]*?```/g, (match) => match.replace(/```\w*\n?/g, "").replace(/```/g, ""))
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/^[-*+]\s+/gm, "• ")
    .replace(/^\d+\.\s+/gm, "")
    .replace(/^>\s+/gm, "")
    .replace(/^---$/gm, "")
    .replace(/\[(x| )\]\s+/gi, (match, checked) => (checked === "x" ? "☑ " : "☐ "))
    .replace(/\|(.+)\|/g, (match) => match.replace(/\|/g, "  ").trim())
    .replace(/^-{3,}$/gm, "")
    .replace(/={3,}$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function markdownToHtml(content: string): string {
  // Simple markdown to HTML conversion for export
  let html = content
    // Code blocks
    .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code class="language-$1">$2</code></pre>')
    // Inline code
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    // Headings
    .replace(/^######\s+(.+)$/gm, "<h6>$1</h6>")
    .replace(/^#####\s+(.+)$/gm, "<h5>$1</h5>")
    .replace(/^####\s+(.+)$/gm, "<h4>$1</h4>")
    .replace(/^###\s+(.+)$/gm, "<h3>$1</h3>")
    .replace(/^##\s+(.+)$/gm, "<h2>$1</h2>")
    .replace(/^#\s+(.+)$/gm, "<h1>$1</h1>")
    // Bold & italic
    .replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    // Strikethrough
    .replace(/~~(.+?)~~/g, "<del>$1</del>")
    // Images
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" />')
    // Links
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    // Blockquotes
    .replace(/^>\s+(.+)$/gm, "<blockquote>$1</blockquote>")
    // Unordered lists
    .replace(/^[-*+]\s+(.+)$/gm, "<li>$1</li>")
    // Ordered lists
    .replace(/^\d+\.\s+(.+)$/gm, "<li>$1</li>")
    // Task lists
    .replace(/\[x\]\s+(.+)/gi, '<li style="list-style:none;">☑ $1</li>')
    .replace(/\[\s?\]\s+(.+)/gi, '<li style="list-style:none;">☐ $1</li>')
    // Horizontal rule
    .replace(/^---$/gm, "<hr />")
    // Paragraphs - wrap non-tag lines
    .replace(/^(?!<[hbloudip]|<li|<hr|<pre|<code|<block|<del|<strong|<em)(.+)$/gm, "<p>$1</p>")
    // Clean up excess paragraphs around block elements
    .replace(/<p>\s*<(h[1-6]|pre|blockquote|hr|li|del)/g, "<$1")
    .replace(/<\/(h[1-6]|pre|blockquote|hr|li|del)>\s*<\/p>/g, "</$1>");

  return html;
}

function getHtmlTemplate(content: string, title: string): string {
  const bodyHtml = markdownToHtml(content);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
      line-height: 1.7;
      color: #1a1a1a;
      max-width: 800px;
      margin: 0 auto;
      padding: 2rem;
    }
    h1 { font-size: 1.875rem; font-weight: 700; margin: 1.5rem 0 0.75rem; padding-bottom: 0.3rem; border-bottom: 1px solid #e5e7eb; letter-spacing: -0.025em; }
    h2 { font-size: 1.5rem; font-weight: 600; margin: 1.5rem 0 0.5rem; padding-bottom: 0.25rem; border-bottom: 1px solid #e5e7eb; letter-spacing: -0.025em; }
    h3 { font-size: 1.25rem; font-weight: 600; margin: 1.25rem 0 0.5rem; letter-spacing: -0.025em; }
    p { margin: 0.75rem 0; }
    code { background: #f3f4f6; padding: 0.125rem 0.375rem; border-radius: 0.25rem; font-size: 0.875rem; font-family: 'SF Mono', 'Fira Code', monospace; }
    pre { background: #1e1e2e; color: #cdd6f4; padding: 1rem; border-radius: 0.5rem; overflow-x: auto; margin: 1rem 0; }
    pre code { background: none; padding: 0; color: inherit; }
    blockquote { border-left: 4px solid #10b981; padding: 0.5rem 1rem; margin: 1rem 0; background: #f0fdf4; border-radius: 0 0.25rem 0.25rem 0; color: #374151; }
    a { color: #059669; text-decoration: underline; }
    img { max-width: 100%; border-radius: 0.5rem; margin: 1rem 0; }
    hr { border: none; border-top: 1px solid #e5e7eb; margin: 1.5rem 0; }
    li { margin: 0.25rem 0; padding-left: 0.5rem; }
    ul, ol { padding-left: 1.5rem; margin: 0.5rem 0; }
    table { width: 100%; border-collapse: collapse; margin: 1rem 0; }
    th, td { border: 1px solid #e5e7eb; padding: 0.5rem 0.75rem; text-align: left; }
    th { background: #f3f4f6; font-weight: 600; }
    @media print {
      body { padding: 1rem; }
      pre { border: 1px solid #e5e7eb; }
      blockquote { border-left-width: 3px; }
    }
  </style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

export default function ExportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { activeContent, selectedFileId, files } = useEditorStore();
  const [format, setFormat] = useState<ExportFormat>("markdown");
  const [copied, setCopied] = useState(false);

  const fileName = files.find((f) => f.id === selectedFileId)?.name || "untitled.md";
  const baseName = fileName.replace(/\.(md|markdown|txt)$/, "");

  const exportedContent = useMemo(() => {
    switch (format) {
      case "markdown":
        return activeContent;
      case "html":
        return getHtmlTemplate(activeContent, baseName);
      case "plaintext":
        return stripMarkdown(activeContent);
      default:
        return activeContent;
    }
  }, [format, activeContent, baseName]);

  const fileExtension = useMemo(() => {
    switch (format) {
      case "html": return ".html";
      case "plaintext": return ".txt";
      default: return ".md";
    }
  }, [format]);

  const mimeType = useMemo(() => {
    switch (format) {
      case "html": return "text/html;charset=utf-8";
      case "plaintext": return "text/plain;charset=utf-8";
      default: return "text/markdown;charset=utf-8";
    }
  }, [format]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(exportedContent);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Failed to copy");
    }
  }, [exportedContent]);

  const handleDownload = useCallback(() => {
    const blob = new Blob([exportedContent], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${baseName}${fileExtension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported as ${fileExtension}`);
  }, [exportedContent, mimeType, baseName, fileExtension]);

  const formats: Array<{
    id: ExportFormat;
    label: string;
    icon: React.ReactNode;
    description: string;
  }> = [
    {
      id: "markdown",
      label: "Markdown",
      icon: <FileTextIcon className="h-4 w-4" />,
      description: "Original markdown source",
    },
    {
      id: "html",
      label: "HTML",
      icon: <CodeIcon className="h-4 w-4" />,
      description: "Rendered HTML with inline styles",
    },
    {
      id: "plaintext",
      label: "Plain Text",
      icon: <FileIcon className="h-4 w-4" />,
      description: "Stripped markdown formatting",
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DownloadIcon className="h-5 w-5 text-emerald-500" />
            Export
          </DialogTitle>
        </DialogHeader>

        {/* Format selector */}
        <div className="grid grid-cols-3 gap-2">
          {formats.map((f) => (
            <button
              key={f.id}
              className={cn(
                "flex flex-col items-center gap-1.5 p-3 rounded-lg border transition-colors",
                format === f.id
                  ? "border-emerald-500 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400"
                  : "border-border hover:border-foreground/20 hover:bg-accent/50 text-muted-foreground"
              )}
              onClick={() => setFormat(f.id)}
            >
              {f.icon}
              <span className="text-xs font-medium">{f.label}</span>
              <span className="text-[10px] text-muted-foreground/70">{f.description}</span>
            </button>
          ))}
        </div>

        {/* Preview */}
        <div className="flex-1 overflow-hidden flex flex-col min-h-0">
          <div className="flex items-center justify-between px-3 py-2 border-b shrink-0">
            <span className="text-xs font-medium flex items-center gap-1.5">
              <EyeIcon className="h-3.5 w-3.5 text-muted-foreground" />
              Preview — {baseName}{fileExtension}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {exportedContent.length.toLocaleString()} chars
            </span>
          </div>
          <ScrollArea className="flex-1">
            <pre className="text-xs p-3 whitespace-pre-wrap break-words font-mono text-muted-foreground leading-relaxed max-h-64">
              {exportedContent.substring(0, 3000)}
              {exportedContent.length > 3000 && "\n\n... (truncated preview)"}
            </pre>
          </ScrollArea>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => {
              onOpenChange(false);
              setTimeout(() => window.print(), 100);
            }}
            disabled={!activeContent.trim()}
          >
            <PrinterIcon className="h-3.5 w-3.5" />
            Print
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={handleCopy}
            disabled={!activeContent.trim()}
          >
            {copied ? <CheckIcon className="h-3.5 w-3.5 text-emerald-500" /> : <CopyIcon className="h-3.5 w-3.5" />}
            {copied ? "Copied!" : "Copy to Clipboard"}
          </Button>
          <Button
            size="sm"
            className="gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white"
            onClick={handleDownload}
            disabled={!activeContent.trim()}
          >
            <DownloadIcon className="h-3.5 w-3.5" />
            Download {fileExtension}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
