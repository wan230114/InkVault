"use client";

import React, { useEffect, useRef, useState, useCallback, useId } from "react";

interface MermaidRendererProps {
  code: string;
  isDark: boolean;
}

export default function MermaidRenderer({ code, isDark }: MermaidRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState(false);
  const instanceId = useId();
  const renderCountRef = useRef(0);

  const renderDiagram = useCallback(async (chartCode: string) => {
    try {
      const mermaid = (await import("mermaid")).default;
      mermaid.initialize({
        startOnLoad: false,
        theme: isDark ? "dark" : "default",
        securityLevel: "loose",
        fontFamily: "ui-sans-serif, system-ui, sans-serif",
      });

      const id = `mermaid-${instanceId.replace(/:/g, "")}-${renderCountRef.current++}`;
      const { svg: renderedSvg } = await mermaid.render(id, chartCode.trim());
      setSvg(renderedSvg);
      setError(false);
    } catch (err) {
      console.error("Mermaid render error:", err);
      setError(true);
      setSvg("");
    }
  }, [isDark, instanceId]);

  useEffect(() => {
    if (!code.trim()) return;
    renderDiagram(code);
  }, [code, renderDiagram]);

  if (error) {
    return (
      <div className="my-3 p-4 rounded-lg bg-muted/50 border border-border">
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          Diagram failed to render
        </div>
        <pre className="text-xs text-muted-foreground/70 bg-muted/50 rounded p-2 overflow-x-auto">
          {code.trim().substring(0, 200)}
          {code.trim().length > 200 && "..."}
        </pre>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="my-3 p-4 rounded-lg bg-muted/30 border border-border overflow-x-auto flex justify-center"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
