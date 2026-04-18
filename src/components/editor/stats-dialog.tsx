"use client";

import React, { useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useEditorStore } from "@/store/editor-store";
import {
  FileTextIcon,
  TypeIcon,
  AlignLeftIcon,
  ClockIcon,
  BookOpenIcon,
  MessageSquareIcon,
  BarChart3Icon,
  HashIcon,
  TimerIcon,
  TrendingUpIcon,
} from "lucide-react";

interface StatsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Common English stop words to exclude from word frequency
const STOP_WORDS = new Set([
  "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
  "of", "with", "by", "from", "is", "it", "its", "was", "were", "are",
  "be", "been", "being", "have", "has", "had", "do", "does", "did",
  "will", "would", "could", "should", "may", "might", "shall", "can",
  "not", "no", "nor", "so", "if", "then", "than", "that", "this",
  "these", "those", "he", "she", "we", "they", "i", "you", "me",
  "him", "her", "us", "them", "my", "your", "his", "our", "their",
  "what", "which", "who", "whom", "when", "where", "why", "how",
  "all", "each", "every", "both", "few", "more", "most", "other",
  "some", "such", "only", "own", "same", "also", "just", "about",
  "above", "after", "again", "as", "because", "before", "below",
  "between", "during", "into", "out", "over", "under", "until", "up",
  "very", "too", "here", "there", "once", "any", "while", "more",
]);

function StatCard({
  icon,
  label,
  value,
  sublabel,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sublabel?: string;
}) {
  return (
    <div className="flex flex-col items-start gap-1 p-3 rounded-lg bg-muted/50 border">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {icon}
        <span className="text-[11px] font-medium uppercase tracking-wide">{label}</span>
      </div>
      <span className="text-xl font-bold tabular-nums">{value}</span>
      {sublabel && (
        <span className="text-[10px] text-muted-foreground">{sublabel}</span>
      )}
    </div>
  );
}

export default function StatsDialog({ open, onOpenChange }: StatsDialogProps) {
  const { activeContent, selectedFileId } = useEditorStore();

  const stats = useMemo(() => {
    if (!activeContent || !selectedFileId) {
      return null;
    }

    const content = activeContent;
    const characters = content.length;
    const charactersNoSpaces = content.replace(/\s/g, "").length;
    const lines = content.split("\n").length;
    const nonEmptyLines = content.split("\n").filter((l) => l.trim().length > 0).length;

    // Words
    const words = content.trim() ? content.trim().split(/\s+/) : [];
    const wordCount = words.length;

    // Sentences (approximate: split by . ! ?)
    const sentences = content.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;

    // Paragraphs (non-empty lines separated by blank lines)
    const paragraphs = content
      .split(/\n\s*\n/)
      .filter((p) => p.trim().length > 0).length;

    // Average word length
    const avgWordLength =
      wordCount > 0
        ? (words.reduce((sum, w) => sum + w.replace(/[^a-zA-Z]/g, "").length, 0) / wordCount).toFixed(1)
        : "0";

    // Reading time (avg 200 wpm)
    const readingTime = Math.max(1, Math.ceil(wordCount / 200));
    const readingMinutes = wordCount / 200;
    const readingSeconds = Math.round((readingMinutes % 1) * 60);

    // Speaking time (avg 130 wpm)
    const speakingTime = Math.max(1, Math.ceil(wordCount / 130));
    const speakingMinutes = wordCount / 130;
    const speakingSeconds = Math.round((speakingMinutes % 1) * 60);

    // Word frequency
    const wordFreq: Record<string, number> = {};
    words.forEach((w) => {
      const cleaned = w.toLowerCase().replace(/[^a-z'-]/g, "");
      if (cleaned.length < 2 || STOP_WORDS.has(cleaned)) return;
      wordFreq[cleaned] = (wordFreq[cleaned] || 0) + 1;
    });
    const topWords = Object.entries(wordFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    // Flesch-Kincaid readability (approximate)
    // FK = 0.39 * (total words / total sentences) + 11.8 * (total syllables / total words) - 15.59
    const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
    let fleschKincaid = 0;
    if (sentences > 0 && wordCount > 0) {
      fleschKincaid =
        0.39 * (wordCount / sentences) +
        11.8 * (syllables / wordCount) -
        15.59;
    }

    // Flesch Reading Ease
    let fleschReadingEase = 0;
    if (sentences > 0 && wordCount > 0) {
      fleschReadingEase =
        206.835 -
        1.015 * (wordCount / sentences) -
        84.6 * (syllables / wordCount);
    }

    // Reading level label
    let readingLevel = "N/A";
    if (fleschKincaid <= 5) readingLevel = "Very Easy";
    else if (fleschKincaid <= 8) readingLevel = "Easy";
    else if (fleschKincaid <= 10) readingLevel = "Moderate";
    else if (fleschKincaid <= 12) readingLevel = "Difficult";
    else readingLevel = "Very Difficult";

    return {
      characters,
      charactersNoSpaces,
      wordCount,
      sentences,
      paragraphs,
      lines,
      nonEmptyLines,
      avgWordLength,
      readingTime,
      readingSeconds,
      speakingTime,
      speakingSeconds,
      topWords,
      fleschKincaid: fleschKincaid.toFixed(1),
      fleschReadingEase: Math.round(fleschReadingEase),
      readingLevel,
    };
  }, [activeContent, selectedFileId]);

  if (!stats) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Writing Statistics</DialogTitle>
            <DialogDescription>No file selected.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );
  }

  const maxWordFreq = stats.topWords.length > 0 ? stats.topWords[0][1] : 1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BarChart3Icon className="h-5 w-5 text-emerald-500" />
            Writing Statistics
          </DialogTitle>
          <DialogDescription>
            Detailed analysis of your document&apos;s content and readability.
          </DialogDescription>
        </DialogHeader>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
          <StatCard
            icon={<TypeIcon className="h-3.5 w-3.5" />}
            label="Characters"
            value={stats.characters.toLocaleString()}
            sublabel={`${stats.charactersNoSpaces.toLocaleString()} without spaces`}
          />
          <StatCard
            icon={<HashIcon className="h-3.5 w-3.5" />}
            label="Words"
            value={stats.wordCount.toLocaleString()}
          />
          <StatCard
            icon={<AlignLeftIcon className="h-3.5 w-3.5" />}
            label="Lines"
            value={stats.lines.toLocaleString()}
            sublabel={`${stats.nonEmptyLines} non-empty`}
          />
          <StatCard
            icon={<MessageSquareIcon className="h-3.5 w-3.5" />}
            label="Sentences"
            value={stats.sentences.toLocaleString()}
          />
          <StatCard
            icon={<FileTextIcon className="h-3.5 w-3.5" />}
            label="Paragraphs"
            value={stats.paragraphs.toLocaleString()}
          />
          <StatCard
            icon={<TrendingUpIcon className="h-3.5 w-3.5" />}
            label="Avg Word Length"
            value={stats.avgWordLength}
            sublabel="characters per word"
          />
          <StatCard
            icon={<ClockIcon className="h-3.5 w-3.5" />}
            label="Reading Time"
            value={`${stats.readingTime} min`}
            sublabel={`~${stats.readingSeconds}s remaining`}
          />
          <StatCard
            icon={<TimerIcon className="h-3.5 w-3.5" />}
            label="Speaking Time"
            value={`${stats.speakingTime} min`}
            sublabel={`~${stats.speakingSeconds}s remaining`}
          />
          <StatCard
            icon={<BookOpenIcon className="h-3.5 w-3.5" />}
            label="Readability"
            value={stats.readingLevel}
            sublabel={`FK Grade ${stats.fleschKincaid} | Ease: ${stats.fleschReadingEase}`}
          />
        </div>

        {/* Top Words */}
        {stats.topWords.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <BarChart3Icon className="h-4 w-4 text-muted-foreground" />
              Top 10 Most Frequent Words
            </h3>
            <div className="space-y-1.5">
              {stats.topWords.map(([word, count], idx) => (
                <div
                  key={word}
                  className="flex items-center gap-3 text-sm"
                >
                  <span className="w-5 text-right text-xs text-muted-foreground font-mono">
                    {idx + 1}
                  </span>
                  <div className="flex-1 flex items-center gap-2">
                    <span className="min-w-[80px] font-medium">{word}</span>
                    <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500/30 rounded-full transition-all duration-300"
                        style={{
                          width: `${(count / maxWordFreq) * 100}%`,
                          minWidth: "4px",
                        }}
                      />
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground font-mono min-w-[28px] text-right">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Count syllables in a word (English approximation)
function countSyllables(word: string): number {
  word = word.toLowerCase().replace(/[^a-z]/g, "");
  if (word.length <= 3) return 1;

  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "");
  word = word.replace(/^y/, "");

  const match = word.match(/[aeiouy]{1,2}/g);
  return match ? Math.max(1, match.length) : 1;
}
