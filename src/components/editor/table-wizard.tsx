"use client";

import React, { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MinusIcon, PlusIcon, AlignLeftIcon, AlignCenterIcon, AlignRightIcon } from "lucide-react";

interface TableWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (markdown: string) => void;
  existingTable?: string | null;
}

type Alignment = "left" | "center" | "right";

function parseMarkdownTable(md: string): {
  headers: string[];
  rows: string[][];
  alignments: Alignment[];
  hasHeader: boolean;
} | null {
  const lines = md.trim().split("\n").filter((l) => l.trim());
  if (lines.length < 2) return null;

  const headerCells = lines[0]
    .split("|")
    .map((c) => c.trim())
    .filter((c) => c !== "");

  const sepLine = lines[1];
  if (!sepLine.match(/^\|?[\s:-]+\|?/)) return null;

  const sepCells = sepLine.split("|").filter((c) => c.trim());
  const alignments: Alignment[] = sepCells.map((cell) => {
    const trimmed = cell.trim();
    if (trimmed.startsWith(":") && trimmed.endsWith(":")) return "center";
    if (trimmed.endsWith(":")) return "right";
    return "left";
  });

  const rows: string[][] = [];
  for (let i = 2; i < lines.length; i++) {
    const cells = lines[i]
      .split("|")
      .map((c) => c.trim())
      .filter((c) => c !== "");
    rows.push(cells);
  }

  return {
    headers: headerCells,
    rows,
    alignments,
    hasHeader: true,
  };
}

function generateMarkdown(
  headers: string[],
  rows: string[][],
  alignments: Alignment[],
  hasHeader: boolean
): string {
  const colCount = Math.max(headers.length, ...rows.map((r) => r.length));
  const paddedHeaders = [...headers];
  while (paddedHeaders.length < colCount) paddedHeaders.push("");

  const paddedRows = rows.map((row) => {
    const padded = [...row];
    while (padded.length < colCount) padded.push("");
    return padded;
  });

  const lines: string[] = [];

  if (hasHeader) {
    lines.push("| " + paddedHeaders.join(" | ") + " |");
    const sep = alignments
      .slice(0, colCount)
      .map((a) => {
        switch (a) {
          case "center":
            return ":---:";
          case "right":
            return "----:";
          default:
            return "----";
        }
      });
    while (sep.length < colCount) sep.push("----");
    lines.push("| " + sep.join(" | ") + " |");
  } else {
    lines.push("| " + paddedHeaders.map(() => "----").join(" | ") + " |");
  }

  for (const row of paddedRows) {
    lines.push("| " + row.join(" | ") + " |");
  }

  return lines.join("\n");
}

export default function TableWizard({
  open,
  onOpenChange,
  onInsert,
  existingTable,
}: TableWizardProps) {
  // Parse existing table on open
  const parsedTable = useMemo(() => {
    if (!open || !existingTable) return null;
    return parseMarkdownTable(existingTable);
  }, [open, existingTable]);

  const [rowCount, setRowCount] = useState(3);
  const [colCount, setColCount] = useState(3);
  const [hasHeader, setHasHeader] = useState(true);
  const [alignments, setAlignments] = useState<Alignment[]>(["left", "left", "left"]);
  const [cells, setCells] = useState<string[][]>([
    ["Header 1", "Header 2", "Header 3"],
    ["Cell", "Cell", "Cell"],
    ["Cell", "Cell", "Cell"],
  ]);

  // Initialize from parsed table on dialog open
  const initializedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!open) {
      initializedRef.current = null;
      return;
    }
    if (parsedTable && initializedRef.current !== existingTable) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- dialog initialization from props
      setRowCount(parsedTable.rows.length + 1);
      setColCount(parsedTable.headers.length);
      setHasHeader(parsedTable.hasHeader);
      setAlignments(parsedTable.alignments);
      setCells([parsedTable.headers, ...parsedTable.rows]);
      initializedRef.current = existingTable || "";
    }
  }, [open, parsedTable, existingTable]);

  // Sync alignments when colCount changes
  const effectiveAlignments = useMemo(() => {
    const synced = [...alignments];
    while (synced.length < colCount) synced.push("left");
    return synced.slice(0, colCount);
  }, [alignments, colCount]);

  // Sync cells grid when dimensions change
  const effectiveCells = useMemo(() => {
    const synced = cells.map((row) => {
      const newRow = [...row];
      while (newRow.length < colCount) newRow.push("");
      return newRow.slice(0, colCount);
    });
    while (synced.length < rowCount) {
      synced.push(new Array(colCount).fill(""));
    }
    return synced.slice(0, rowCount);
  }, [cells, rowCount, colCount]);

  const updateCell = useCallback((rowIdx: number, colIdx: number, value: string) => {
    setCells((prev) => {
      const newCells = [...prev.map((r) => [...r])];
      newCells[rowIdx][colIdx] = value;
      return newCells;
    });
  }, []);

  const cycleAlignment = useCallback((colIdx: number) => {
    setAlignments((prev) => {
      const newAlignments = [...prev];
      const current = newAlignments[colIdx];
      const next: Record<Alignment, Alignment> = {
        left: "center",
        center: "right",
        right: "left",
      };
      newAlignments[colIdx] = next[current];
      return newAlignments;
    });
  }, []);

  const addRow = useCallback(() => {
    setRowCount((r) => r + 1);
  }, []);

  const removeRow = useCallback(
    (idx: number) => {
      if (effectiveCells.length <= 2) return;
      setCells((prev) => prev.filter((_, i) => i !== idx));
      setRowCount((r) => r - 1);
    },
    [effectiveCells.length]
  );

  const addColumn = useCallback(() => {
    setColCount((c) => c + 1);
  }, []);

  const removeColumn = useCallback(
    (idx: number) => {
      if (colCount <= 2) return;
      setCells((prev) => prev.map((row) => row.filter((_, i) => i !== idx)));
      setAlignments((prev) => prev.filter((_, i) => i !== idx));
      setColCount((c) => c - 1);
    },
    [colCount]
  );

  const markdown = useMemo(() => {
    const headers = hasHeader ? effectiveCells[0] : effectiveCells[0].map(() => "");
    const rows = hasHeader ? effectiveCells.slice(1) : effectiveCells;
    return generateMarkdown(headers, rows, effectiveAlignments, hasHeader);
  }, [effectiveCells, effectiveAlignments, hasHeader]);

  const handleInsert = useCallback(() => {
    onInsert(markdown);
    onOpenChange(false);
  }, [markdown, onInsert, onOpenChange]);

  const AlignmentIcon = ({ align }: { align: Alignment }) => {
    switch (align) {
      case "center":
        return <AlignCenterIcon className="h-3 w-3" />;
      case "right":
        return <AlignRightIcon className="h-3 w-3" />;
      default:
        return <AlignLeftIcon className="h-3 w-3" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="text-base">📊</span>
            {parsedTable ? "Edit Table" : "Insert Table"}
          </DialogTitle>
          <DialogDescription>
            {parsedTable
              ? "Modify the table structure and cell contents"
              : "Configure your markdown table"}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 mt-2">
          {/* Config */}
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Rows:</span>
              <Button
                variant="outline"
                size="icon"
                className="h-6 w-6"
                onClick={() => setRowCount((r) => Math.max(2, r - 1))}
              >
                <MinusIcon className="h-3 w-3" />
              </Button>
              <span className="w-6 text-center font-mono text-xs">{effectiveCells.length}</span>
              <Button
                variant="outline"
                size="icon"
                className="h-6 w-6"
                onClick={addRow}
              >
                <PlusIcon className="h-3 w-3" />
              </Button>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Cols:</span>
              <Button
                variant="outline"
                size="icon"
                className="h-6 w-6"
                onClick={() => setColCount((c) => Math.max(2, c - 1))}
              >
                <MinusIcon className="h-3 w-3" />
              </Button>
              <span className="w-6 text-center font-mono text-xs">{colCount}</span>
              <Button
                variant="outline"
                size="icon"
                className="h-6 w-6"
                onClick={addColumn}
              >
                <PlusIcon className="h-3 w-3" />
              </Button>
            </div>
            <label className="flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={hasHeader}
                onChange={(e) => setHasHeader(e.target.checked)}
                className="rounded"
              />
              Header row
            </label>
          </div>

          {/* Table Grid Editor */}
          <div className="border rounded-md overflow-hidden">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-muted/50">
                  <th className="w-6 border-r" />
                  {Array.from({ length: colCount }).map((_, ci) => (
                    <th key={ci} className="border-r last:border-r-0 p-0">
                      <button
                        className="w-full h-7 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
                        onClick={() => cycleAlignment(ci)}
                        title={`Alignment: ${effectiveAlignments[ci]}`}
                      >
                        <AlignmentIcon align={effectiveAlignments[ci]} />
                      </button>
                    </th>
                  ))}
                  <th className="w-6" />
                </tr>
              </thead>
              <tbody>
                {effectiveCells.map((row, ri) => (
                  <tr key={ri} className="group">
                    <td className="border-r text-center text-[10px] text-muted-foreground py-1 bg-muted/30">
                      {hasHeader && ri === 0 ? "H" : ri}
                    </td>
                    {row.map((cell, ci) => (
                      <td key={ci} className="border-r last:border-r-0 p-0">
                        <input
                          type="text"
                          value={cell}
                          onChange={(e) => updateCell(ri, ci, e.target.value)}
                          className="w-full h-7 px-1.5 text-xs bg-transparent focus:outline-none focus:bg-accent/30 border-0"
                          placeholder={hasHeader && ri === 0 ? `Col ${ci + 1}` : ""}
                        />
                      </td>
                    ))}
                    <td className="p-0.5">
                      {effectiveCells.length > 2 && (
                        <button
                          className="h-6 w-6 flex items-center justify-center text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive transition-all rounded"
                          onClick={() => removeRow(ri)}
                        >
                          <MinusIcon className="h-3 w-3" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Markdown Preview */}
          <div>
            <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-1">
              Markdown Preview
            </div>
            <pre className="bg-muted/50 rounded-md p-3 text-xs font-mono overflow-x-auto max-h-32 overflow-y-auto whitespace-pre">
              {markdown}
            </pre>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t mt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleInsert}>
            {parsedTable ? "Apply" : "Insert Table"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
