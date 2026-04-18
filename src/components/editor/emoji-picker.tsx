"use client";

import React, { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { cn } from "@/lib/utils";
import { SmileIcon, SearchIcon, ClockIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// Static emoji map organized by category
const EMOJI_MAP: Record<string, { emoji: string; name: string }[]> = {
  Smileys: [
    { emoji: "😀", name: "grinning" },
    { emoji: "😃", name: "smiley" },
    { emoji: "😄", name: "smile" },
    { emoji: "😁", name: "grin" },
    { emoji: "😆", name: "laughing" },
    { emoji: "😅", name: "sweat smile" },
    { emoji: "🤣", name: "rolling laughing" },
    { emoji: "😂", name: "joy" },
    { emoji: "🙂", name: "slightly smiling" },
    { emoji: "😉", name: "wink" },
    { emoji: "😊", name: "blush" },
    { emoji: "😇", name: "innocent" },
    { emoji: "🥰", name: "smiling heart" },
    { emoji: "😍", name: "heart eyes" },
    { emoji: "🤩", name: "star struck" },
    { emoji: "😘", name: "kissing heart" },
    { emoji: "😋", name: "yum" },
    { emoji: "😛", name: "tongue" },
    { emoji: "😜", name: "wink tongue" },
    { emoji: "🤪", name: "zany" },
    { emoji: "😎", name: "cool" },
    { emoji: "🤗", name: "hugging" },
    { emoji: "🤔", name: "thinking" },
    { emoji: "🤫", name: "shushing" },
    { emoji: "🤭", name: "hand over mouth" },
    { emoji: "😴", name: "sleeping" },
    { emoji: "😢", name: "crying" },
    { emoji: "😭", name: "sobbing" },
    { emoji: "😤", name: "angry" },
    { emoji: "😱", name: "screaming" },
    { emoji: "🥺", name: "pleading" },
  ],
  Gestures: [
    { emoji: "👍", name: "thumbs up" },
    { emoji: "👎", name: "thumbs down" },
    { emoji: "👋", name: "waving" },
    { emoji: "🤚", name: "raised hand" },
    { emoji: "✋", name: "hand" },
    { emoji: "🖐️", name: "spread hand" },
    { emoji: "👌", name: "ok hand" },
    { emoji: "🤌", name: "pinched fingers" },
    { emoji: "✌️", name: "victory" },
    { emoji: "🤞", name: "crossed fingers" },
    { emoji: "🤙", name: "call me" },
    { emoji: "👏", name: "clapping" },
    { emoji: "🙌", name: "raising hands" },
    { emoji: "🤝", name: "handshake" },
    { emoji: "💪", name: "muscle" },
    { emoji: "🫶", name: "heart hands" },
    { emoji: "🙏", name: "pray" },
    { emoji: "🎉", name: "party" },
    { emoji: "🎊", name: "confetti" },
    { emoji: "🎈", name: "balloon" },
    { emoji: "🤝", name: "deal" },
    { emoji: "👊", name: "fist bump" },
    { emoji: "🫰", name: "hand with index finger and thumb crossed" },
    { emoji: "🤟", name: "love you gesture" },
  ],
  Hearts: [
    { emoji: "❤️", name: "red heart" },
    { emoji: "🧡", name: "orange heart" },
    { emoji: "💛", name: "yellow heart" },
    { emoji: "💚", name: "green heart" },
    { emoji: "💙", name: "blue heart" },
    { emoji: "💜", name: "purple heart" },
    { emoji: "🖤", name: "black heart" },
    { emoji: "🤍", name: "white heart" },
    { emoji: "💕", name: "two hearts" },
    { emoji: "💞", name: "revolving hearts" },
    { emoji: "💓", name: "beating heart" },
    { emoji: "💗", name: "growing heart" },
    { emoji: "💖", name: "sparkling heart" },
    { emoji: "💘", name: "cupid" },
    { emoji: "💝", name: "gift heart" },
    { emoji: "🔥", name: "fire" },
    { emoji: "⭐", name: "star" },
    { emoji: "💯", name: "hundred" },
    { emoji: "✨", name: "sparkles" },
    { emoji: "🌟", name: "glowing star" },
  ],
  Objects: [
    { emoji: "📝", name: "memo" },
    { emoji: "📌", name: "pushpin" },
    { emoji: "📎", name: "paperclip" },
    { emoji: "✏️", name: "pencil" },
    { emoji: "🖊️", name: "pen" },
    { emoji: "📁", name: "folder" },
    { emoji: "📂", name: "open folder" },
    { emoji: "📄", name: "page" },
    { emoji: "📋", name: "clipboard" },
    { emoji: "📊", name: "chart" },
    { emoji: "💡", name: "light bulb" },
    { emoji: "🔑", name: "key" },
    { emoji: "🔒", name: "lock" },
    { emoji: "💻", name: "laptop" },
    { emoji: "📱", name: "phone" },
    { emoji: "📧", name: "email" },
    { emoji: "💬", name: "speech bubble" },
    { emoji: "🔗", name: "link" },
    { emoji: "🖼️", name: "frame" },
    { emoji: "📊", name: "bar chart" },
  ],
  Symbols: [
    { emoji: "✅", name: "check mark" },
    { emoji: "❌", name: "cross mark" },
    { emoji: "⭐", name: "star" },
    { emoji: "💡", name: "light bulb" },
    { emoji: "🚀", name: "rocket" },
    { emoji: "⚡", name: "lightning" },
    { emoji: "💎", name: "gem" },
    { emoji: "🎯", name: "target" },
    { emoji: "🏆", name: "trophy" },
    { emoji: "⏰", name: "alarm" },
    { emoji: "📌", name: "pin" },
    { emoji: "⚙️", name: "gear" },
    { emoji: "🔄", name: "repeat" },
    { emoji: "➕", name: "plus" },
    { emoji: "➖", name: "minus" },
    { emoji: "✖️", name: "multiply" },
    { emoji: "➗", name: "divide" },
    { emoji: "💯", name: "100" },
    { emoji: "🆕", name: "new" },
    { emoji: "🆗", name: "ok" },
    { emoji: "⚠️", name: "warning" },
    { emoji: "🚫", name: "prohibited" },
    { emoji: "♻️", name: "recycle" },
    { emoji: "⚛️", name: "atom" },
  ],
};

const RECENT_KEY = "collabmd-recent-emojis";
const MAX_RECENT = 12;

function getRecentEmojis(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
  } catch {
    return [];
  }
}

function addRecentEmoji(emoji: string) {
  try {
    const recent = getRecentEmojis().filter((e) => e !== emoji);
    recent.unshift(emoji);
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, MAX_RECENT)));
  } catch {
    // ignore
  }
}

const CATEGORIES = Object.keys(EMOJI_MAP);

interface EmojiPickerProps {
  onInsertEmoji: (emoji: string) => void;
}

export default function EmojiPicker({ onInsertEmoji }: EmojiPickerProps) {
  const [open, setOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState(CATEGORIES[0]);
  const [search, setSearch] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus search input when popover opens
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  // Reset state when popover closes
  const handleOpenChange = useCallback((newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      setSearch("");
      setActiveCategory(CATEGORIES[0]);
    }
  }, []);

  const recentEmojis = useMemo(() => getRecentEmojis(), [open]);

  // Filter emojis by search
  const filteredEmojis = useMemo(() => {
    if (!search.trim()) return EMOJI_MAP[activeCategory] || [];
    const lower = search.toLowerCase();
    return Object.values(EMOJI_MAP)
      .flat()
      .filter((e) => e.name.includes(lower) || e.emoji.includes(search));
  }, [search, activeCategory]);

  const handleEmojiClick = useCallback(
    (emoji: string) => {
      onInsertEmoji(emoji);
      addRecentEmoji(emoji);
      setOpen(false);
    },
    [onInsertEmoji]
  );

  // Expose open state for command palette
  React.useEffect(() => {
    (EmojiPicker as any).__open = () => setOpen(true);
  }, []);

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
              <SmileIcon className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">
          Insert Emoji
        </TooltipContent>
      </Tooltip>

      <PopoverContent className="w-72 p-0" side="bottom" align="start">
        {/* Search */}
        <div className="p-2 border-b">
          <div className="relative">
            <SearchIcon className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              ref={inputRef}
              placeholder="Search emojis..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-7 h-8 text-sm"
            />
          </div>
        </div>

        {/* Category tabs */}
        {!search.trim() && (
          <div className="flex items-center gap-0.5 px-2 py-1.5 border-b overflow-x-auto scrollbar-none"
            style={{ scrollbarWidth: "none" }}
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                className={cn(
                  "px-2 py-1 text-[11px] rounded-md whitespace-nowrap transition-colors shrink-0",
                  activeCategory === cat
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                )}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Emoji grid */}
        <div className="h-52 overflow-y-auto p-2">
          {/* Recent emojis section */}
          {!search.trim() && activeCategory === CATEGORIES[0] && recentEmojis.length > 0 && (
            <div className="mb-2">
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5 px-1">
                <ClockIcon className="h-3 w-3" />
                Recent
              </div>
              <div className="grid grid-cols-6 gap-0.5">
                {recentEmojis.map((emoji) => (
                  <button
                    key={emoji}
                    className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-accent text-base transition-colors"
                    onClick={() => handleEmojiClick(emoji)}
                    title={emoji}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <div className="border-t border-border/50 my-2" />
            </div>
          )}

          {/* Category emojis */}
          <div className="grid grid-cols-6 gap-0.5">
            {filteredEmojis.map(({ emoji, name }) => (
              <button
                key={`${emoji}-${name}`}
                className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-accent text-base transition-colors"
                onClick={() => handleEmojiClick(emoji)}
                title={name}
              >
                {emoji}
              </button>
            ))}
          </div>

          {filteredEmojis.length === 0 && (
            <div className="text-center py-6 text-muted-foreground text-xs">
              No emojis found
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
