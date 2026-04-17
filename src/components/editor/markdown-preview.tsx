"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useEditorStore } from "@/store/editor-store";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { useTheme } from "next-themes";

function MarkdownPreviewInner({ content }: { content: string }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        code(props: any) {
          const { children, className, node, ref, ...rest } = props;
          const match = /language-(\w+)/.exec(className || "");

          return match ? (
            <SyntaxHighlighter
              style={oneDark}
              language={match[1]}
              PreTag="div"
              customStyle={{
                margin: 0,
                borderRadius: "0.5rem",
                fontSize: "0.8125rem",
                background: isDark ? "#1a1a2e" : "#f6f8fa",
              }}
            >
              {String(children).replace(/\n$/, "")}
            </SyntaxHighlighter>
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
          return (
            <img
              src={src}
              alt={alt || ""}
              className="preview-img max-w-full rounded-lg border my-2 cursor-zoom-in"
              loading="lazy"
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
          // Check if this is a body row (not header) for striping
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
          return (
            <a
              href={href}
              className="preview-link text-emerald-600 dark:text-emerald-400 underline underline-offset-2 hover:text-emerald-700 dark:hover:text-emerald-300"
              target="_blank"
              rel="noopener noreferrer"
              {...rest}
            >
              {children}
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
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

export default function MarkdownPreview() {
  const { activeContent, selectedFileId } = useEditorStore();

  if (!selectedFileId) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <div className="text-center">
          <div className="text-4xl mb-2 opacity-30">📝</div>
          <p className="text-sm">Select a file to preview</p>
        </div>
      </div>
    );
  }

  if (!activeContent.trim()) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <div className="text-center">
          <div className="text-4xl mb-2 opacity-30">✨</div>
          <p className="text-sm">Start writing to see the preview</p>
        </div>
      </div>
    );
  }

  return (
    <div className="markdown-preview overflow-y-auto h-full p-6 md:p-8 lg:p-10">
      <article className="prose prose-sm dark:prose-invert max-w-3xl mx-auto prose-headings:font-semibold prose-p:leading-7 prose-pre:p-0 prose-img:my-3">
        <MarkdownPreviewInner content={activeContent} />
      </article>
    </div>
  );
}
