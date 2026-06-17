"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useEditorStore } from "@/store/editor-store";
import { cn } from "@/lib/utils";
import {
  TargetIcon,
  Edit3Icon,
  CheckIcon,
  PartyPopperIcon,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const STORAGE_KEY = "collabmd-writing-goals";

interface GoalsData {
  date: string;
  dailyWordCount: number;
  goal: number;
  timestamps: number[];
}

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

function loadData(): GoalsData {
  if (typeof window === "undefined") {
    return { date: getToday(), dailyWordCount: 0, goal: 1000, timestamps: [] };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw) as GoalsData;
      const today = getToday();
      if (data.date === today) {
        return data;
      }
      // Reset for new day
      return { date: today, dailyWordCount: 0, goal: data.goal, timestamps: [] };
    }
  } catch {
    // ignore
  }
  return { date: getToday(), dailyWordCount: 0, goal: 1000, timestamps: [] };
}

function saveData(data: GoalsData) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export default function WritingGoals() {
  const { activeContent } = useEditorStore();
  const [data, setData] = useState<GoalsData | null>(null);
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState("1000");
  const [celebrating, setCelebrating] = useState(false);
  const prevWordCountRef = useRef(0);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setData(loadData()));
    return () => cancelAnimationFrame(frame);
  }, []);

  const currentWordCount = useMemo(() => {
    return activeContent.trim() ? activeContent.trim().split(/\s+/).length : 0;
  }, [activeContent]);

  // Track word count changes
  useEffect(() => {
    if (!data) return;
    const newWords = Math.max(0, currentWordCount - prevWordCountRef.current);
    if (newWords > 0) {
      const newData = {
        ...data,
        dailyWordCount: data.dailyWordCount + newWords,
        timestamps: [...data.timestamps, Date.now()],
      };
      setData(newData);
      saveData(newData);

      // Check if goal reached
      if (data.dailyWordCount < data.goal && newData.dailyWordCount >= data.goal) {
        setCelebrating(true);
        setTimeout(() => setCelebrating(false), 3000);
      }
    }
    prevWordCountRef.current = currentWordCount;
  }, [currentWordCount, data]);

  // Focus edit input
  useEffect(() => {
    if (editing && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editing]);

  const handleSaveGoal = useCallback(() => {
    const val = parseInt(editValue);
    if (isNaN(val) || val < 1) return;
    if (data) {
      const newData = { ...data, goal: val };
      setData(newData);
      saveData(newData);
    }
    setEditing(false);
  }, [editValue, data]);

  if (!data) return null;

  const progress = Math.min(100, Math.round((data.dailyWordCount / data.goal) * 100));
  const remaining = Math.max(0, data.goal - data.dailyWordCount);

  // Estimate time remaining based on recent typing speed
  const recentTimestamps = data.timestamps.filter(
    (t) => Date.now() - t < 5 * 60 * 1000 // last 5 minutes
  );
  const timeRemaining =
    recentTimestamps.length > 2
      ? Math.round(
          (remaining / (data.dailyWordCount / (recentTimestamps.length * 30))) * 30
        )
      : null;

  const circumference = 2 * Math.PI * 32;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const goalReached = data.dailyWordCount >= data.goal;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs transition-colors duration-150 cursor-pointer",
            goalReached
              ? "bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/20"
              : "bg-muted hover:bg-accent/80 text-muted-foreground/80 hover:text-foreground/80"
          )}
          title="Daily writing goal - click for details"
        >
          <TargetIcon className="h-3 w-3" />
          <span className="font-medium">{progress}%</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        sideOffset={8}
        className="w-56 p-0"
      >
        <div className="p-3">
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <TargetIcon className="h-3.5 w-3.5 text-emerald-500" />
              Daily Goal
            </div>
          </div>

          {/* Circular progress */}
          <div className="flex items-center gap-3">
            <div className="relative shrink-0" style={{ width: 72, height: 72 }}>
              <svg width="72" height="72" viewBox="0 0 72 72" className="-rotate-90" shapeRendering="geometricPrecision">
                <circle
                  cx="36"
                  cy="36"
                  r="32"
                  fill="none"
                  stroke="currentColor"
                  className="text-muted/50"
                  strokeWidth="4"
                  shapeRendering="geometricPrecision"
                />
                <circle
                  cx="36"
                  cy="36"
                  r="32"
                  fill="none"
                  stroke="currentColor"
                  className={cn(
                    progress >= 100 ? "text-emerald-400" : "text-emerald-500"
                  )}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: "stroke-dashoffset 0.5s ease" }}
                  shapeRendering="geometricPrecision"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-base font-bold leading-none">{progress}%</span>
                <span className="text-[8px] text-muted-foreground mt-0.5 leading-none">
                  {data.dailyWordCount}/{data.goal}
                </span>
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              {editing ? (
                <div className="flex items-center gap-1">
                  <input
                    ref={editInputRef}
                    type="number"
                    min={1}
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveGoal();
                      if (e.key === "Escape") setEditing(false);
                    }}
                    className="w-16 h-6 text-xs border rounded px-1.5 bg-background"
                  />
                  <button
                    className="h-6 w-6 flex items-center justify-center rounded hover:bg-accent text-emerald-500"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSaveGoal();
                    }}
                  >
                    <CheckIcon className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <button
                  className="text-[10px] text-muted-foreground hover:text-foreground flex items-center gap-0.5 transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditValue(String(data.goal));
                    setEditing(true);
                  }}
                >
                  <Edit3Icon className="h-2.5 w-2.5" />
                  {data.goal.toLocaleString()} words
                </button>
              )}

              {remaining > 0 ? (
                <div className="text-[10px] text-muted-foreground mt-1">
                  {remaining} remaining
                  {timeRemaining !== null && timeRemaining > 0 && (
                    <span> · ~{timeRemaining}m left</span>
                  )}
                </div>
              ) : (
                <div className="text-[10px] text-emerald-500 font-medium mt-1 flex items-center gap-0.5">
                  <PartyPopperIcon className="h-2.5 w-2.5" />
                  Goal reached!
                </div>
              )}
            </div>
          </div>

          {/* Celebration confetti */}
          {celebrating && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-lg">
              {Array.from({ length: 12 }).map((_, i) => (
                <div
                  key={i}
                  className="absolute w-1.5 h-1.5 rounded-full animate-bounce"
                  style={{
                    backgroundColor: ["#10b981", "#f59e0b", "#ef4444", "#3b82f6", "#8b5cf6", "#ec4899"][i % 6],
                    left: `${10 + (i * 7)}%`,
                    top: `${10 + (i * 5)}%`,
                    animationDelay: `${i * 50}ms`,
                    animationDuration: `${0.4 + Math.random() * 0.4}s`,
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
