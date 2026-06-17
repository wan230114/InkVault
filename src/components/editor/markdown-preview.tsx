"use client";

import React, { useRef, useCallback, useEffect, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useEditorStore } from "@/store/editor-store";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { useTheme } from "next-themes";
import { CheckIcon, CopyIcon, ExternalLinkIcon, ArrowUpIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import MermaidRenderer from "@/components/editor/mermaid-renderer";
import { isSyncing, syncScrollTo } from "@/lib/scroll-sync";
import { resolveMarkdownImageSrc } from "@/lib/markdown-assets";
import {
  isMarkdownFileLinkHref,
  resolveMarkdownFileLinkWithFallback,
} from "@/lib/markdown-links";

// Parse headings to generate IDs
function useHeadingIds(content: string) {
  return useMemo(() => {
    if (!content.trim()) return {};
    const regex = /^#{1,6}\s+(.+)$/gm;
    const idMap: Record<string, string> = {};
    let match;
    const idCounters: Record<string, number> = {};
    while ((match = regex.exec(content)) !== null) {
      const text = match[1].trim();
      const baseSlug = text
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-");
      idCounters[baseSlug] = (idCounters[baseSlug] || 0) + 1;
      const id = idCounters[baseSlug] > 1 ? `${baseSlug}-${idCounters[baseSlug]}` : baseSlug;
      idMap[text] = id;
    }
    return idMap;
  }, [content]);
}

function CodeBlock({
  codeText,
  className,
  isDark,
}: {
  codeText: string;
  className: string;
  isDark: boolean;
}) {
  const [copied, setCopied] = React.useState(false);
  const language = className.replace(/language-/, "") || "text";

  // Map language names to friendly display names
  const friendlyLangMap: Record<string, string> = {
    js: "JavaScript", ts: "TypeScript", tsx: "TSX", jsx: "JSX",
    py: "Python", rb: "Ruby", rs: "Rust", go: "Go", java: "Java",
    cpp: "C++", c: "C", cs: "C#", php: "PHP", swift: "Swift",
    kt: "Kotlin", sh: "Shell", bash: "Bash", sql: "SQL",
    html: "HTML", css: "CSS", json: "JSON", yaml: "YAML",
    toml: "TOML", xml: "XML", md: "Markdown", txt: "Text",
    dockerfile: "Dockerfile", graphql: "GraphQL", vue: "Vue",
    scss: "SCSS", sass: "Sass", less: "Less",
  };
  const friendlyLang = friendlyLangMap[language.toLowerCase()] || language;

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Fallback
      const textarea = document.createElement("textarea");
      textarea.value = codeText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  }, [codeText]);

  return (
    <div className="relative group my-4 rounded-lg overflow-hidden shadow-sm border border-border/40">
      {/* Header with language badge and copy button */}
      <div className="code-block-header">
        <span className="code-lang-badge">
          {friendlyLang}
        </span>
        <button
          className={cn(
            "flex items-center justify-center h-6 px-2 rounded transition-all duration-150 text-xs",
            copied
              ? "text-emerald-500"
              : "text-muted-foreground hover:text-foreground hover:bg-accent/80"
          )}
          onClick={handleCopy}
          title={copied ? "Copied!" : "Copy code"}
          aria-label={copied ? "Copied!" : "Copy code"}
        >
          {copied ? (
            <span className="flex items-center gap-1"><CheckIcon className="h-3 w-3" /> Copied</span>
          ) : (
            <span className="flex items-center gap-1"><CopyIcon className="h-3 w-3" /> Copy</span>
          )}
        </button>
      </div>
      <SyntaxHighlighter
        style={oneDark}
        language={language}
        PreTag="div"
        customStyle={{
          margin: 0,
          borderRadius: "0 0 0.5rem 0.5rem",
          fontSize: "0.8125rem",
          background: isDark ? "#1a1a2e" : "#f6f8fa",
          padding: "1rem",
        }}
      >
        {codeText.replace(/\n$/, "")}
      </SyntaxHighlighter>
    </div>
  );
}

interface MarkdownPreviewProps {
  onImageClick?: (src: string, alt: string) => void;
  editorScrollRef?: React.MutableRefObject<HTMLTextAreaElement | null>;
  previewScrollRef?: React.MutableRefObject<HTMLDivElement | null>;
}

function parseImagesFromMarkdown(content: string): Array<{ src: string; alt: string }> {
  const images: Array<{ src: string; alt: string }> = [];
  // Match markdown image syntax: ![alt](src)
  const imgRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;
  let match;
  while ((match = imgRegex.exec(content)) !== null) {
    images.push({ alt: match[1] || "", src: match[2] });
  }
  // Also match HTML img tags: <img src="..." alt="...">
  const htmlImgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*(?:alt=["']([^"']*)["'])?/gi;
  while ((match = htmlImgRegex.exec(content)) !== null) {
    images.push({ alt: match[2] || "", src: match[1] });
  }
  return images;
}

function MarkdownPreviewInner({
  content,
  fileId,
  onScroll,
  onImageClick,
  previewScrollRef,
}: {
  content: string;
  fileId: string | null;
  onScroll?: (e: React.UIEvent<HTMLDivElement>) => void;
  onImageClick?: (src: string, alt: string) => void;
  previewScrollRef?: React.MutableRefObject<HTMLDivElement | null>;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const headingIds = useHeadingIds(content);
  const [showBackToTop, setShowBackToTop] = React.useState(false);
  const [canScrollTop, setCanScrollTop] = React.useState(false);
  const [canScrollBottom, setCanScrollBottom] = React.useState(false);
  const previewRef = React.useRef<HTMLDivElement>(null);
  const files = useEditorStore((state) => state.files);
  const selectFile = useEditorStore((state) => state.selectFile);

  const setPreviewRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      previewRef.current = node;
      if (previewScrollRef) {
        previewScrollRef.current = node;
      }
    },
    [previewScrollRef]
  );

  const handleScrollInternal = React.useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    setShowBackToTop(el.scrollTop > 200);
    setCanScrollTop(el.scrollTop > 2);
    setCanScrollBottom(el.scrollTop + el.clientHeight < el.scrollHeight - 2);
    onScroll?.(e);
  }, [onScroll]);

  const scrollToTop = React.useCallback(() => {
    const el = previewRef.current;
    if (el) {
      el.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const handleLinkClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, href: unknown) => {
      if (!isMarkdownFileLinkHref(href)) return;

      e.preventDefault();
      e.stopPropagation();
      void resolveMarkdownFileLinkWithFallback(href, fileId, files, async () => {
        const res = await fetch("/api/files");
        if (!res.ok) return [];
        const latestFiles = await res.json();
        return Array.isArray(latestFiles) ? latestFiles : [];
      }).then((target) => {
        if (target) {
          void selectFile(target.fileId);
        }
      });
    },
    [fileId, files, selectFile]
  );

  // Build reverse map: full heading text -> id
  const getHeadingId = useCallback(
    (text: string) => {
      return headingIds[text] || text
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-");
    },
    [headingIds]
  );

  const headingComponents: Record<string, React.FC<any>> = {};
  for (let level = 1; level <= 6; level++) {
    const HeadingTag = `h${level}` as keyof React.JSX.IntrinsicElements;
    headingComponents[HeadingTag] = function HeadingWithAnchor(props: any) {
      const { children, node, ...rest } = props;
      const text = typeof children === "string" ? children : "";
      const id = getHeadingId(text);

      return React.createElement(
        HeadingTag,
        { id, ...rest, className: "group/heading relative" },
        <>
          {children}
          <a
            href={`#${id}`}
            className="ml-2 opacity-0 group-hover/heading:opacity-100 text-muted-foreground hover:text-emerald-500 transition-all duration-150 no-underline"
            onClick={(e) => {
              e.preventDefault();
              window.location.hash = id;
            }}
            aria-label="Link to this heading"
          >
            #
          </a>
        </>
      );
    };
  }

  return (
    <div className="h-full relative">
      {/* Top gradient fade overlay */}
      <div
        className={cn(
          "preview-fade-top",
          canScrollTop ? "opacity-100" : "opacity-0"
        )}
      />
      {/* Bottom gradient fade overlay */}
      <div
        className={cn(
          "preview-fade-bottom",
          canScrollBottom ? "opacity-100" : "opacity-0"
        )}
      />
      <div ref={setPreviewRefs} className="markdown-preview overflow-y-auto h-full p-6 md:p-8 lg:p-10" onScroll={handleScrollInternal}>
      <article className="prose prose-sm dark:prose-invert max-w-3xl mx-auto prose-headings:font-semibold prose-p:leading-7 prose-pre:p-0 prose-img:my-3">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            code(props: any) {
              const { children, className, node, ref, ...rest } = props;
              const match = /language-(\w+)/.exec(className || "");
              const codeText = String(children);

              // Check for mermaid language
              if (match && match[1] === "mermaid") {
                return <MermaidRenderer code={codeText} isDark={isDark} />;
              }

              return match ? (
                <CodeBlock
                  codeText={codeText}
                  className={className}
                  isDark={isDark}
                />
              ) : (
                <code
                  className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono"
                  {...rest}
                >
                  {children}
                </code>
              );
            },
            img(props: any) {
              const { src, alt, ...rest } = props;
              const resolvedSrc = resolveMarkdownImageSrc(src, fileId);
              return (
                <img
                  src={resolvedSrc}
                  alt={alt || ""}
                  className="preview-img max-w-full rounded-lg border my-2 cursor-zoom-in"
                  loading="lazy"
                  onClick={(e) => {
                    e.preventDefault();
                    onImageClick?.(resolvedSrc, alt || "");
                  }}
                  {...rest}
                />
              );
            },
            table(props: any) {
              return (
                <div className="overflow-x-auto my-3">
                  <table className="min-w-full border-collapse border border-border">
                    {props.children}
                  </table>
                </div>
              );
            },
            thead(props: any) {
              return <thead className="bg-muted">{props.children}</thead>;
            },
            th(props: any) {
              return (
                <th className="border border-border bg-muted px-3 py-1.5 text-left text-sm font-semibold">
                  {props.children}
                </th>
              );
            },
            tr(props: any) {
              const { children, node, ...rest } = props;
              const isHeaderRow = (children as any)?.some?.(
                (child: any) => child?.type === "th"
              );
              return (
                <tr
                  className={
                    isHeaderRow
                      ? ""
                      : "even:bg-muted/30 odd:bg-transparent"
                  }
                  {...rest}
                >
                  {children}
                </tr>
              );
            },
            td(props: any) {
              return (
                <td className="border border-border px-3 py-1.5 text-sm">
                  {props.children}
                </td>
              );
            },
            a(props: any) {
              const { href, children, ...rest } = props;
              const isExternal = href && (href.startsWith("http://") || href.startsWith("https://"));
              return (
                <a
                  href={href}
                  className="preview-link text-emerald-600 dark:text-emerald-400 underline underline-offset-2 hover:text-emerald-700 dark:hover:text-emerald-300 inline-flex items-center gap-0.5"
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noopener noreferrer" : undefined}
                  {...rest}
                  onClick={(e) => handleLinkClick(e, href)}
                >
                  {children}
                  {isExternal && (
                    <ExternalLinkIcon className="h-3 w-3 opacity-50 inline" />
                  )}
                </a>
              );
            },
            blockquote(props: any) {
              return (
                <blockquote className="border-l-4 border-emerald-500 pl-4 italic my-3 text-muted-foreground">
                  {props.children}
                </blockquote>
              );
            },
            hr(props: any) {
              return <hr className="my-6 border-border" />;
            },
            input(props: any) {
              if (props.type === "checkbox") {
                return (
                  <input
                    type="checkbox"
                    checked={props.checked}
                    disabled
                    className="mr-2 rounded border-border"
                  />
                );
              }
              return <input {...props} />;
            },
            ...headingComponents,
          }}
        >
          {content}
        </ReactMarkdown>
      </article>
      </div>
      {/* Back to Top button */}
      <button
        className={cn(
          "fixed bottom-16 right-6 z-50 flex items-center justify-center",
          "h-9 w-9 rounded-full",
          "bg-emerald-500 text-white shadow-lg shadow-emerald-500/25",
          "hover:bg-emerald-600 hover:shadow-emerald-500/40 hover:scale-110",
          "active:scale-95",
          "transition-all duration-200",
          showBackToTop
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 translate-y-2 pointer-events-none"
        )}
        onClick={scrollToTop}
        aria-label="Scroll to top"
        title="Back to top"
      >
        <ArrowUpIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

export default function MarkdownPreview({
  onImageClick,
  editorScrollRef,
  previewScrollRef,
}: MarkdownPreviewProps) {
  const { activeContent, selectedFileId, syncScroll } = useEditorStore();
  const containerRef = useRef<HTMLDivElement>(null);

  // Scroll sync: when the preview scrolls, instantly sync the editor
  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      if (!syncScroll || isSyncing()) return;

      const editor = editorScrollRef?.current;
      const preview = e.currentTarget;
      if (!editor || !preview) {
        return;
      }

      syncScrollTo(preview, editor);
    },
    [editorScrollRef, syncScroll]
  );

  if (!selectedFileId) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <div className="text-center animate-float">
          <div className="text-5xl mb-3 opacity-30">📝</div>
          <p className="text-sm font-medium">Select a file to preview</p>
        </div>
      </div>
    );
  }

  if (!activeContent.trim()) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <div className="text-center animate-float">
          <div className="text-5xl mb-3 opacity-30">✨</div>
          <p className="text-sm font-medium mb-1">Start writing to see the preview</p>
          <p className="text-xs opacity-50">Your markdown will render here in real time</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="h-full">
      <MarkdownPreviewInner
        content={activeContent}
        fileId={selectedFileId}
        onScroll={handleScroll}
        onImageClick={onImageClick}
        previewScrollRef={previewScrollRef}
      />
    </div>
  );
}
