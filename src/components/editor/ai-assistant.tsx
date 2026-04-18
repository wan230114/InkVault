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
  BookOpenIcon,
  Loader2Icon,
  CheckCircleIcon,
  LanguagesIcon,
  HeadingIcon,
  CodeIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  SpellCheckIcon,
  RotateCcwIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  actionLabel?: string;
}

type QuickAction =
  | "improve"
  | "fix_grammar"
  | "summarize"
  | "headings"
  | "explain_code"
  | "translate"
  | "longer"
  | "shorter";

const QUICK_ACTIONS: Array<{
  id: QuickAction;
  label: string;
  icon: React.ReactNode;
  description: string;
}> = [
  { id: "improve", label: "Improve Writing", icon: <SparklesIcon className="h-3 w-3" />, description: "Enhance clarity, flow, and engagement" },
  { id: "fix_grammar", label: "Fix Grammar", icon: <SpellCheckIcon className="h-3 w-3" />, description: "Correct grammar and spelling errors" },
  { id: "summarize", label: "Summarize", icon: <BookOpenIcon className="h-3 w-3" />, description: "Create a concise summary" },
  { id: "headings", label: "Generate Headings", icon: <HeadingIcon className="h-3 w-3" />, description: "Suggest structured headings" },
  { id: "explain_code", label: "Explain Code", icon: <CodeIcon className="h-3 w-3" />, description: "Explain code blocks in the document" },
  { id: "translate", label: "Translate", icon: <LanguagesIcon className="h-3 w-3" />, description: "Translate content to English" },
  { id: "longer", label: "Make Longer", icon: <ArrowUpIcon className="h-3 w-3" />, description: "Expand and add more detail" },
  { id: "shorter", label: "Make Shorter", icon: <ArrowDownIcon className="h-3 w-3" />, description: "Condense and remove fluff" },
];

const ACTION_PROMPTS: Record<QuickAction, (content: string) => string> = {
  improve: (c) => `Please improve the writing quality of the following markdown content. Fix grammar, enhance clarity, improve flow, and make it more engaging. Return only the improved markdown content:\n\n${c}`,
  fix_grammar: (c) => `Please fix all grammar, spelling, and punctuation errors in the following markdown content. Return only the corrected markdown:\n\n${c}`,
  summarize: (c) => `Please provide a concise summary of the following markdown content in 2-4 paragraphs:\n\n${c}`,
  headings: (c) => `Please generate a structured set of headings (H1, H2, H3) that would organize the following content well. Return as markdown headings only:\n\n${c}`,
  explain_code: (c) => `Please identify and explain any code blocks in the following markdown content. For each code block, explain what it does in simple terms:\n\n${c}`,
  translate: (c) => `Please translate the following markdown content to English while preserving the markdown formatting. Return only the translated markdown:\n\n${c}`,
  longer: (c) => `Please expand the following markdown content by adding more details, examples, and explanations while maintaining the same tone and style. Return the expanded markdown:\n\n${c}`,
  shorter: (c) => `Please make the following markdown content shorter and more concise while keeping the key information. Remove fluff and redundancy. Return the condensed markdown:\n\n${c}`,
};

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
  }, [messages, loading]);

  useEffect(() => {
    if (aiAssistantOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [aiAssistantOpen]);

  const sendMessage = useCallback(
    async (prompt: string, actionLabel?: string) => {
      if (!prompt.trim() || loading) return;

      const userMsg: Message = {
        role: "user",
        content: prompt.trim(),
        timestamp: Date.now(),
        actionLabel,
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
            action: actionLabel || "custom",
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
    async (action: QuickAction) => {
      if (!activeContent.trim()) {
        toast.error("No content to analyze. Write something first!");
        return;
      }

      const actionDef = QUICK_ACTIONS.find((a) => a.id === action);
      const prompt = ACTION_PROMPTS[action](activeContent);

      const userMsg: Message = {
        role: "user",
        content: `[${actionDef?.label || action}]`,
        timestamp: Date.now(),
        actionLabel: actionDef?.label,
      };
      setMessages((prev) => [...prev, userMsg]);
      setLoading(true);

      try {
        const res = await fetch("/api/ai-assist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt,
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

  const handleClearHistory = useCallback(() => {
    setMessages([]);
  }, []);

  if (!aiAssistantOpen) return null;

  return (
    <div className="w-80 border-l bg-background flex flex-col shrink-0 shadow-[-4px_0_16px_-4px_rgba(0,0,0,0.08)] dark:shadow-[-4px_0_16px_-4px_rgba(0,0,0,0.3)]">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-border/50 shrink-0">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-md bg-violet-500/15 flex items-center justify-center">
            <Wand2Icon className="h-3.5 w-3.5 text-violet-500" />
          </div>
          <span className="text-sm font-semibold">AI Assistant</span>
        </div>
        <div className="flex items-center gap-0.5">
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={handleClearHistory}
              title="Clear history"
            >
              <RotateCcwIcon className="h-3 w-3" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            onClick={() => setAiAssistantOpen(false)}
          >
            <XIcon className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="px-3 py-2 border-b border-border/50 shrink-0">
        <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-2">
          Quick Actions
        </div>
        <div className="grid grid-cols-2 gap-1">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={action.id}
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-muted/50 hover:bg-muted text-[11px] transition-all duration-150 disabled:opacity-40 hover:shadow-sm text-left"
              onClick={() => handleQuickAction(action.id)}
              disabled={loading || !activeContent.trim()}
              title={action.description}
            >
              <span className="text-muted-foreground shrink-0">{action.icon}</span>
              <span className="truncate font-medium">{action.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-3 space-y-3">
          {messages.length === 0 && (
            <div className="text-center py-10 text-muted-foreground">
              <div className="h-12 w-12 mx-auto mb-3 rounded-full bg-violet-500/10 flex items-center justify-center">
                <Wand2Icon className="h-6 w-6 text-violet-400 opacity-60" />
              </div>
              <p className="text-xs font-medium">AI Writing Assistant</p>
              <p className="text-[11px] mt-1 opacity-60 max-w-[200px] mx-auto leading-relaxed">
                Ask questions about your document or use quick actions to improve your writing.
              </p>
            </div>
          )}
          {messages.map((msg, i) => (
            <div
              key={i}
              className={cn(
                "rounded-lg px-3 py-2.5 text-xs transition-all duration-150",
                msg.role === "user"
                  ? "bg-primary/10 ml-4 border border-primary/10"
                  : "bg-muted/70 mr-4 border border-border/40"
              )}
            >
              <div className="flex items-center gap-1.5 mb-1.5">
                <span className="font-medium text-[10px] uppercase tracking-wider">
                  {msg.role === "user" ? "You" : "AI"}
                </span>
                {msg.actionLabel && msg.role === "user" && (
                  <span className="text-[10px] text-primary/60 bg-primary/10 px-1.5 py-0.5 rounded-full">
                    {msg.actionLabel}
                  </span>
                )}
                <CheckCircleIcon className="h-3 w-3 text-emerald-500/60 ml-auto" />
              </div>
              <div className="whitespace-pre-wrap leading-relaxed break-words">
                {msg.content}
              </div>
              {msg.role === "assistant" && (
                <div className="flex items-center gap-1 mt-2 pt-2 border-t border-border/30">
                  <button
                    className="flex items-center gap-1 px-2 py-1 rounded-md hover:bg-accent/80 text-[10px] text-muted-foreground hover:text-foreground transition-all duration-150 font-medium"
                    onClick={() => handleCopy(msg.content)}
                    title="Copy to clipboard"
                  >
                    <CopyIcon className="h-3 w-3" />
                    Copy
                  </button>
                  <button
                    className="flex items-center gap-1 px-2 py-1 rounded-md hover:bg-accent/80 text-[10px] text-muted-foreground hover:text-foreground transition-all duration-150 font-medium"
                    onClick={() => handleInsert(msg.content)}
                    title="Insert at cursor position"
                  >
                    <ClipboardPasteIcon className="h-3 w-3" />
                    Insert
                  </button>
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-violet-500 px-3 py-2.5 rounded-lg bg-violet-500/5 border border-violet-500/10">
              <Loader2Icon className="h-3.5 w-3.5 animate-spin" />
              <span className="font-medium">AI is thinking...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-3 border-t border-border/50 shrink-0">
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
            className="flex-1 resize-none rounded-md border border-border/60 bg-muted/30 px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-violet-500/40 focus:border-violet-500/40 min-h-[56px] max-h-[120px] transition-all duration-150 placeholder:text-muted-foreground/60"
          />
          <Button
            size="icon"
            className="h-8 w-8 shrink-0 bg-violet-500 hover:bg-violet-600 text-white shadow-sm transition-all duration-150"
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading}
          >
            <SendIcon className="h-3.5 w-3.5" />
          </Button>
        </div>
        <p className="text-[10px] text-muted-foreground/50 mt-1.5 text-center">
          Ctrl+Shift+A to toggle • Enter to send • Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
