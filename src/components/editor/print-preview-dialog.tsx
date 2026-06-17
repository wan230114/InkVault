"use client";

import React, { useState, useMemo } from "react";
import { useEditorStore } from "@/store/editor-store";
import { useTheme } from "next-themes";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  PrinterIcon,
  MonitorIcon,
  TypeIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { resolveMarkdownImageSrc } from "@/lib/markdown-assets";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

type PageSize = "A4" | "Letter";
type MarginSize = "normal" | "narrow" | "wide";

const pageSizes: Record<PageSize, { width: string; height: string; label: string }> = {
  A4: { width: "210mm", height: "297mm", label: "A4" },
  Letter: { width: "8.5in", height: "11in", label: "Letter" },
};

const marginSizes: Record<MarginSize, { padding: string; label: string }> = {
  narrow: { padding: "1cm", label: "Narrow" },
  normal: { padding: "2cm", label: "Normal" },
  wide: { padding: "3cm", label: "Wide" },
};

interface PrintPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function PrintCodeBlock({ codeText, className, isDark }: { codeText: string; className: string; isDark: boolean }) {
  const language = className.replace(/language-/, "") || "text";
  return (
    <SyntaxHighlighter
      style={oneDark}
      language={language}
      PreTag="div"
      customStyle={{
        margin: 0,
        borderRadius: "0.5rem",
        fontSize: "0.8125rem",
        background: isDark ? "#1a1a2e" : "#f6f8fa",
        paddingTop: "1.5rem",
        borderLeft: "4px solid #10b981",
      }}
    >
      {codeText.replace(/\n$/, "")}
    </SyntaxHighlighter>
  );
}

export default function PrintPreviewDialog({ open, onOpenChange }: PrintPreviewDialogProps) {
  const { activeContent, selectedFileId, files } = useEditorStore();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [pageSize, setPageSize] = useState<PageSize>("A4");
  const [marginSize, setMarginSize] = useState<MarginSize>("normal");

  const selectedFile = files.find((f) => f.id === selectedFileId);
  const fileName = selectedFile?.name || "Untitled";

  const currentPage = pageSizes[pageSize];
  const currentMargin = marginSizes[marginSize];

  const wordCount = useMemo(() => {
    return activeContent.trim() ? activeContent.trim().split(/\s+/).length : 0;
  }, [activeContent]);

  const charCount = activeContent.length;
  const lineCount = activeContent.split("\n").length;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="flex items-center gap-2">
                <PrinterIcon className="h-5 w-5 text-emerald-500" />
                Print Preview
              </DialogTitle>
              <DialogDescription className="mt-1">
                Preview how &quot;{fileName}&quot; will look when printed
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Toolbar */}
        <div className="flex items-center gap-2 px-6 py-3 border-b bg-muted/30 shrink-0 flex-wrap">
          <Button
            variant="default"
            size="sm"
            className="bg-emerald-500 hover:bg-emerald-600 text-white"
            onClick={handlePrint}
          >
            <PrinterIcon className="h-4 w-4 mr-1.5" />
            Print
          </Button>

          <div className="h-5 w-px bg-border mx-1" />

          {/* Page size */}
          <div className="flex items-center gap-1.5">
            <MonitorIcon className="h-3.5 w-3.5 text-muted-foreground" />
            <div className="flex items-center bg-background rounded-md border p-0.5">
              {(Object.entries(pageSizes) as [PageSize, typeof pageSizes[PageSize]][]).map(([key, value]) => (
                <button
                  key={key}
                  className={cn(
                    "px-2.5 py-1 text-xs rounded transition-colors",
                    pageSize === key
                      ? "bg-emerald-500 text-white font-medium"
                      : "hover:bg-muted text-muted-foreground"
                  )}
                  onClick={() => setPageSize(key)}
                >
                  {value.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-5 w-px bg-border mx-1" />

          {/* Margin size */}
          <div className="flex items-center gap-1.5">
            <TypeIcon className="h-3.5 w-3.5 text-muted-foreground" />
            <div className="flex items-center bg-background rounded-md border p-0.5">
              {(Object.entries(marginSizes) as [MarginSize, typeof marginSizes[MarginSize]][]).map(([key, value]) => (
                <button
                  key={key}
                  className={cn(
                    "px-2.5 py-1 text-xs rounded transition-colors",
                    marginSize === key
                      ? "bg-emerald-500 text-white font-medium"
                      : "hover:bg-muted text-muted-foreground"
                  )}
                  onClick={() => setMarginSize(key)}
                >
                  {value.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ml-auto text-xs text-muted-foreground">
            {lineCount} lines · {charCount.toLocaleString()} chars · {wordCount.toLocaleString()} words
          </div>
        </div>

        {/* Preview area */}
        <div className="flex-1 overflow-auto print-preview-container p-8">
          <div className="print-preview-page mx-auto" style={{ width: currentPage.width, minHeight: currentPage.height, padding: currentMargin.padding }}>
            <div className="markdown-preview overflow-visible !p-0 !h-auto" style={{ color: "#000", background: "transparent" }}>
              <article className="prose prose-sm max-w-none prose-headings:font-semibold prose-p:leading-7 prose-img:my-3" style={{ color: "#000" }}>
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code(props: any) {
                      const { children, className, node, ref, ...rest } = props;
                      const match = /language-(\w+)/.exec(className || "");
                      const codeText = String(children);
                      return match ? (
                        <PrintCodeBlock codeText={codeText} className={className} isDark={false} />
                      ) : (
                        <code className="bg-gray-100 px-1.5 py-0.5 rounded text-sm font-mono text-gray-800" {...rest}>
                          {children}
                        </code>
                      );
                    },
                    img(props: any) {
                      const { src, alt, ...rest } = props;
                      const resolvedSrc = resolveMarkdownImageSrc(src, selectedFileId);
                      return (
                        <img
                          src={resolvedSrc}
                          alt={alt || ""}
                          className="max-w-full rounded-lg border my-2"
                          loading="lazy"
                          {...rest}
                        />
                      );
                    },
                    table(props: any) {
                      return (
                        <div className="overflow-x-auto my-3">
                          <table className="min-w-full border-collapse border border-gray-300">
                            {props.children}
                          </table>
                        </div>
                      );
                    },
                    thead(props: any) {
                      return <thead className="bg-gray-100">{props.children}</thead>;
                    },
                    th(props: any) {
                      return (
                        <th className="border border-gray-300 bg-gray-100 px-3 py-1.5 text-left text-sm font-semibold text-gray-800">
                          {props.children}
                        </th>
                      );
                    },
                    tr(props: any) {
                      const { children, node, ...rest } = props;
                      return <tr className="even:bg-gray-50 odd:bg-transparent" {...rest}>{children}</tr>;
                    },
                    td(props: any) {
                      return (
                        <td className="border border-gray-300 px-3 py-1.5 text-sm text-gray-700">
                          {props.children}
                        </td>
                      );
                    },
                    blockquote(props: any) {
                      return (
                        <blockquote className="border-l-4 border-emerald-500 pl-4 italic my-3 text-gray-600">
                          {props.children}
                        </blockquote>
                      );
                    },
                    a(props: any) {
                      const { href, children, ...rest } = props;
                      return (
                        <a
                          href={href}
                          className="text-emerald-600 underline"
                          target="_blank"
                          rel="noopener noreferrer"
                          {...rest}
                        >
                          {children}
                        </a>
                      );
                    },
                    hr(props: any) {
                      return <hr className="my-6 border-gray-300" />;
                    },
                    input(props: any) {
                      if (props.type === "checkbox") {
                        return <input type="checkbox" checked={props.checked} disabled className="mr-2 rounded border-gray-300" />;
                      }
                      return <input {...props} />;
                    },
                  }}
                >
                  {activeContent}
                </ReactMarkdown>
              </article>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
