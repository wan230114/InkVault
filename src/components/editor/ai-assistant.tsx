"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { useEditorStore } from "@/store/editor-store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  XIcon,
  SendIcon,
  SparklesIcon,
  CopyIcon,
  ClipboardPasteIcon,
  Wand2Icon,
  FileTextIcon,
  ListIcon,
  BookOpenIcon,
  Loader2Icon,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export default function AIAssistantPanel({
  onInsertAtCursor,
}: {
  onInsertAtCursor: (text: string) => void;
}) {
  const aiAssistantOpen = useEditorStore((s) => s.aiAssistantOpen);
  const setAiAssistantOpen = useEditorStore((s) => s.setAiAssistantOpen);
  const activeContent = useEditorStore((s) => s.activeContent);
  const selectedFileId = useEditorStore((s) => s.selectedFileId);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (aiAssistantOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [aiAssistantOpen]);

  const sendMessage = useCallback(
    async (prompt: string) => {
      if (!prompt.trim() || loading) return;

      const userMsg: Message = {
        role: "user",
        content: prompt.trim(),
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setLoading(true);

      try {
        const res = await fetch("/api/ai-assist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: prompt.trim(),
            context: activeContent,
            action: "custom",
          }),
        });

        if (!res.ok) {
          throw new Error("Failed to get response");
        }

        const data = await res.json();
        const assistantMsg: Message = {
          role: "assistant",
          content: data.response || "No response generated.",
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch {
        const errorMsg: Message = {
          role: "assistant",
          content: "Sorry, I encountered an error. Please try again.",
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, errorMsg]);
        toast.error("AI request failed");
      } finally {
        setLoading(false);
      }
    },
    [activeContent, loading]
  );

  const handleQuickAction = useCallback(
    async (action: "improve" | "summarize" | "outline") => {
      if (!activeContent.trim()) {
        toast.error("No content to analyze");
        return;
      }

      const actionLabels = {
        improve: "Improve Writing",
        summarize: "Summarize",
        outline: "Generate Outline",
      };

      const actionPrompts = {
        improve: `Please improve the writing quality of the following markdown content. Fix grammar, enhance clarity, improve flow, and make it more engaging. Return only the improved markdown content:\n\n${activeContent}`,
        summarize: `Please provide a concise summary of the following markdown content:\n\n${activeContent}`,
        outline: `Please generate a structured document outline based on the following markdown content. Return it as markdown with headings:\n\n${activeContent}`,
      };

      const userMsg: Message = {
        role: "user",
        content: `[${actionLabels[action]}]`,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setLoading(true);

      try {
        const res = await fetch("/api/ai-assist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: actionPrompts[action],
            context: activeContent,
            action,
          }),
        });

        if (!res.ok) throw new Error("Failed");

        const data = await res.json();
        const assistantMsg: Message = {
          role: "assistant",
          content: data.response || "No response generated.",
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch {
        toast.error("AI request failed");
      } finally {
        setLoading(false);
      }
    },
    [activeContent]
  );

  const handleCopy = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  }, []);

  const handleInsert = useCallback(
    (text: string) => {
      onInsertAtCursor(text);
      toast.success("Inserted into editor");
    },
    [onInsertAtCursor]
  );

  if (!aiAssistantOpen) return null;

  return (
    <div className="w-80 border-l bg-background flex flex-col shrink-0 shadow-[-4px_0_16px_-4px_rgba(0,0,0,0.08)] dark:shadow-[-4px_0_16px_-4px_rgba(0,0,0,0.3)]">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b shrink-0">
        <div className="flex items-center gap-2">
          <Wand2Icon className="h-4 w-4 text-violet-500" />
          <span className="text-sm font-semibold">AI Assistant</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setAiAssistantOpen(false)}
        >
          <XIcon className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Quick Actions */}
      <div className="px-3 py-2 border-b shrink-0">
        <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-1.5">
          Quick Actions
        </div>
        <div className="flex gap-1.5">
          <button
            className="flex items-center gap-1 px-2 py-1 rounded-md bg-muted/60 hover:bg-muted text-xs transition-colors disabled:opacity-50"
            onClick={() => handleQuickAction("improve")}
            disabled={loading || !activeContent.trim()}
          >
            <SparklesIcon className="h-3 w-3" />
            Improve
          </button>
          <button
            className="flex items-center gap-1 px-2 py-1 rounded-md bg-muted/60 hover:bg-muted text-xs transition-colors disabled:opacity-50"
            onClick={() => handleQuickAction("summarize")}
            disabled={loading || !activeContent.trim()}
          >
            <BookOpenIcon className="h-3 w-3" />
            Summarize
          </button>
          <button
            className="flex items-center gap-1 px-2 py-1 rounded-md bg-muted/60 hover:bg-muted text-xs transition-colors disabled:opacity-50"
            onClick={() => handleQuickAction("outline")}
            disabled={loading || !activeContent.trim()}
          >
            <ListIcon className="h-3 w-3" />
            Outline
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
        {messages.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <Wand2Icon className="h-8 w-8 mx-auto mb-2 opacity-30" />
            <p className="text-xs">Ask me anything about your document.</p>
            <p className="text-[10px] mt-1 opacity-60">
              Use quick actions or type a custom prompt.
            </p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div
            key={i}
            className={cn(
              "rounded-lg px-3 py-2 text-xs",
              msg.role === "user"
                ? "bg-primary/10 ml-4"
                : "bg-muted mr-4"
            )}
          >
            <div className="font-medium text-[10px] mb-1 opacity-50">
              {msg.role === "user" ? "You" : "AI"}
            </div>
            <div className="whitespace-pre-wrap leading-relaxed break-words">
              {msg.content}
            </div>
            {msg.role === "assistant" && (
              <div className="flex items-center gap-1 mt-2 pt-1 border-t border-border/50">
                <button
                  className="flex items-center gap-0.5 px-1.5 py-0.5 rounded hover:bg-accent text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => handleCopy(msg.content)}
                  title="Copy"
                >
                  <CopyIcon className="h-3 w-3" />
                  Copy
                </button>
                <button
                  className="flex items-center gap-0.5 px-1.5 py-0.5 rounded hover:bg-accent text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => handleInsert(msg.content)}
                  title="Insert at cursor"
                >
                  <ClipboardPasteIcon className="h-3 w-3" />
                  Insert
                </button>
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground px-3">
            <Loader2Icon className="h-3 w-3 animate-spin" />
            Thinking...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t shrink-0">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage(input);
              }
            }}
            placeholder="Ask about your document..."
            rows={2}
            className="flex-1 resize-none rounded-md border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring min-h-[56px] max-h-[120px]"
          />
          <Button
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading}
          >
            <SendIcon className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
