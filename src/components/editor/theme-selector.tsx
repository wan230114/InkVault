"use client";

import React from "react";
import { useEditorStore } from "@/store/editor-store";
import { cn } from "@/lib/utils";
import { PaletteIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export const THEMES = {
  default: {
    name: "Default",
    description: "Emerald green accent",
    accent: "oklch(0.55 0.15 155)",
    accentLight: "oklch(0.55 0.15 155 / 10%)",
    accentMuted: "oklch(0.55 0.15 155 / 40%)",
    dotColor: "bg-emerald-500",
    preview: "border-emerald-500",
  },
  ocean: {
    name: "Ocean Blue",
    description: "Cool sky and cyan tones",
    accent: "oklch(0.55 0.15 220)",
    accentLight: "oklch(0.55 0.15 220 / 10%)",
    accentMuted: "oklch(0.55 0.15 220 / 40%)",
    dotColor: "bg-sky-500",
    preview: "border-sky-500",
  },
  sunset: {
    name: "Sunset",
    description: "Warm amber and orange",
    accent: "oklch(0.65 0.18 60)",
    accentLight: "oklch(0.65 0.18 60 / 10%)",
    accentMuted: "oklch(0.65 0.18 60 / 40%)",
    dotColor: "bg-amber-500",
    preview: "border-amber-500",
  },
} as const;

export type ThemeKey = keyof typeof THEMES;

export function applyThemeToCSS(theme: ThemeKey) {
  if (typeof document === "undefined") return;
  const t = THEMES[theme];
  const root = document.documentElement;
  root.style.setProperty("--editor-accent", t.accent);
  root.style.setProperty("--editor-accent-light", t.accentLight);
  root.style.setProperty("--editor-accent-muted", t.accentMuted);
}

export default function ThemeSelector() {
  const editorTheme = useEditorStore((s) => s.editorTheme);
  const setEditorTheme = useEditorStore((s) => s.setEditorTheme);

  const handleSelect = (key: ThemeKey) => {
    setEditorTheme(key);
    applyThemeToCSS(key);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground"
          title="Editor Theme"
        >
          <PaletteIcon className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56 p-2">
        <div className="text-xs font-medium text-muted-foreground mb-2 px-1">
          Editor Theme
        </div>
        <div className="space-y-1">
          {(Object.entries(THEMES) as [ThemeKey, typeof THEMES[ThemeKey]][]).map(
            ([key, theme]) => (
              <button
                key={key}
                className={cn(
                  "w-full flex items-center gap-3 px-2.5 py-2 rounded-md text-sm transition-colors text-left",
                  editorTheme === key
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-muted text-foreground"
                )}
                onClick={() => handleSelect(key)}
              >
                <span
                  className={cn(
                    "h-4 w-4 rounded-full shrink-0 ring-2 ring-offset-1 ring-offset-background",
                    theme.dotColor,
                    editorTheme === key ? "ring-current" : "ring-transparent"
                  )}
                />
                <div className="min-w-0">
                  <div className="font-medium text-xs">{theme.name}</div>
                  <div className="text-[10px] text-muted-foreground truncate">
                    {theme.description}
                  </div>
                </div>
              </button>
            )
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
