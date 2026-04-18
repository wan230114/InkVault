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
import {
  MinusIcon,
  PlusIcon,
  AlignLeftIcon,
  AlignCenterIcon,
  AlignRightIcon,
  LayoutGridIcon,
  GitCompareIcon,
  DollarSignIcon,
  CalendarIcon,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface TableWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (markdown: string) => void;
  existingTable?: string | null;
}

type Alignment = "left" | "center" | "right";
type ColumnType = "text" | "checkbox" | "number";

interface QuickTemplate {
  id: string;
  name: string;
  icon: React.ReactNode;
  description: string;
  generate: () => { headers: string[]; rows: string[][]; alignments: Alignment[]; columnTypes: ColumnType[] };
}

const QUICK_TEMPLATES: QuickTemplate[] = [
  {
    id: "simple",
    name: "Simple Table",
    icon: <LayoutGridIcon className="h-4 w-4" />,
    description: "Basic text table with headers",
    generate: () => ({
      headers: ["Column 1", "Column 2", "Column 3"],
      rows: [
        ["Row 1 Data", "Row 1 Data", "Row 1 Data"],
        ["Row 2 Data", "Row 2 Data", "Row 2 Data"],
      ],
      alignments: ["left", "left", "left"],
      columnTypes: ["text", "text", "text"],
    }),
  },
  {
    id: "comparison",
    name: "Comparison Table",
    icon: <GitCompareIcon className="h-4 w-4" />,
    description: "Compare features side by side",
    generate: () => ({
      headers: ["Feature", "Option A", "Option B"],
      rows: [
        ["Price", "$10/month", "$20/month"],
        ["Storage", "5 GB", "50 GB"],
        ["Support", "Email", "24/7 Chat"],
        ["Custom Domain", "❌", "✅"],
      ],
      alignments: ["left", "center", "center"],
      columnTypes: ["text", "text", "text"],
    }),
  },
  {
    id: "pricing",
    name: "Pricing Table",
    icon: <DollarSignIcon className="h-4 w-4" />,
    description: "Product/service pricing plans",
    generate: () => ({
      headers: ["Plan", "Price", "Features", "Best For"],
      rows: [
        ["Free", "$0", "Basic features", "Personal use"],
        ["Pro", "$19/mo", "All features + API", "Small teams"],
        ["Enterprise", "$99/mo", "Custom + SLA", "Large orgs"],
      ],
      alignments: ["left", "right", "left", "left"],
      columnTypes: ["text", "number", "text", "text"],
    }),
  },
  {
    id: "schedule",
    name: "Schedule / Timeline",
    icon: <CalendarIcon className="h-4 w-4" />,
    description: "Weekly schedule or timeline",
    generate: () => ({
      headers: ["Time", "Monday", "Tuesday", "Wednesday"],
      rows: [
        ["9:00 AM", "Standup", "Design Review", "Sprint Planning"],
        ["10:00 AM", "Feature Dev", "Feature Dev", "Code Review"],
        ["11:00 AM", "Code Review", "Testing", "Feature Dev"],
        ["2:00 PM", "Documentation", "Feature Dev", "Testing"],
      ],
      alignments: ["left", "left", "left", "left"],
      columnTypes: ["text", "text", "text", "text"],
    }),
  },
];

function parseMarkdownTable(md: string): {
  headers: string[];
  rows: string[][];
  alignments: Alignment[];
  hasHeader: boolean;
  columnTypes: ColumnType[];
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

  const columnTypes: ColumnType[] = headerCells.map(() => "text");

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
    columnTypes,
  };
}

function generateMarkdown(
  headers: string[],
  rows: string[][],
  alignments: Alignment[],
  hasHeader: boolean,
  _columnTypes?: ColumnType[]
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

const COLUMN_TYPE_ICONS: Record<ColumnType, string> = {
  text: "Aa",
  checkbox: "☑",
  number: "#",
};

const COLUMN_TYPE_OPTIONS: ColumnType[] = ["text", "checkbox", "number"];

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
  const [columnTypes, setColumnTypes] = useState<ColumnType[]>(["text", "text", "text"]);
  const [cells, setCells] = useState<string[][]>([
    ["Header 1", "Header 2", "Header 3"],
    ["Cell", "Cell", "Cell"],
    ["Cell", "Cell", "Cell"],
  ]);
  const [activeTab, setActiveTab] = useState<"builder" | "templates">("builder");

  // Initialize from parsed table on dialog open
  const [initializedWith, setInitializedWith] = useState<string | null>(null);

  // Apply initialization from parsed table when dialog opens
  const [prevIsOpen, setPrevIsOpen] = useState(open);
  if (open !== prevIsOpen) {
    setPrevIsOpen(open);
  }

  // Reset initialization tracking when dialog closes
  const [prevIsOpenForReset, setPrevIsOpenForReset] = useState(open);
  if (open !== prevIsOpenForReset) {
    if (!open) {
      setInitializedWith(null);
    }
    setPrevIsOpenForReset(open);
  }

  // Initialize from parsed table when dialog first opens
  const [prevOpenForInit, setPrevOpenForInit] = useState(open);
  if (open && !prevOpenForInit) {
    setPrevOpenForInit(open);
    if (parsedTable && initializedWith !== existingTable) {
      setRowCount(parsedTable.rows.length + 1);
      setColCount(parsedTable.headers.length);
      setHasHeader(parsedTable.hasHeader);
      setAlignments(parsedTable.alignments);
      setCells([parsedTable.headers, ...parsedTable.rows]);
      setColumnTypes(parsedTable.columnTypes);
      setInitializedWith(existingTable || "");
      setActiveTab("builder");
    } else if (!parsedTable && !initializedWith) {
      setInitializedWith("default");
      setActiveTab("templates");
    }
  }

  // Sync alignments when colCount changes
  const effectiveAlignments = useMemo(() => {
    const synced = [...alignments];
    while (synced.length < colCount) synced.push("left");
    return synced.slice(0, colCount);
  }, [alignments, colCount]);

  // Sync column types when colCount changes
  const effectiveColumnTypes = useMemo(() => {
    const synced = [...columnTypes];
    while (synced.length < colCount) synced.push("text");
    return synced.slice(0, colCount);
  }, [columnTypes, colCount]);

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

  const cycleColumnType = useCallback((colIdx: number) => {
    setColumnTypes((prev) => {
      const newTypes = [...prev];
      const current = newTypes[colIdx];
      const types: ColumnType[] = ["text", "checkbox", "number"];
      const nextIdx = (types.indexOf(current) + 1) % types.length;
      newTypes[colIdx] = types[nextIdx];
      return newTypes;
    });
  }, []);

  const addRow = useCallback(() => {
    setRowCount((r) => Math.min(20, r + 1));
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
    setColCount((c) => Math.min(10, c + 1));
  }, []);

  const removeColumn = useCallback(
    (idx: number) => {
      if (colCount <= 2) return;
      setCells((prev) => prev.map((row) => row.filter((_, i) => i !== idx)));
      setAlignments((prev) => prev.filter((_, i) => i !== idx));
      setColumnTypes((prev) => prev.filter((_, i) => i !== idx));
      setColCount((c) => c - 1);
    },
    [colCount]
  );

  const markdown = useMemo(() => {
    const headers = hasHeader ? effectiveCells[0] : effectiveCells[0].map(() => "");
    const rows = hasHeader ? effectiveCells.slice(1) : effectiveCells;
    return generateMarkdown(headers, rows, effectiveAlignments, hasHeader, effectiveColumnTypes);
  }, [effectiveCells, effectiveAlignments, hasHeader, effectiveColumnTypes]);

  const handleInsert = useCallback(() => {
    onInsert(markdown);
    onOpenChange(false);
  }, [markdown, onInsert, onOpenChange]);

  const handleApplyTemplate = useCallback((template: QuickTemplate) => {
    const { headers, rows, alignments: tmplAlignments, columnTypes: tmplColTypes } = template.generate();
    setCells([headers, ...rows]);
    setRowCount(rows.length + 1);
    setColCount(headers.length);
    setAlignments(tmplAlignments);
    setColumnTypes(tmplColTypes);
    setHasHeader(true);
    setActiveTab("builder");
  }, []);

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
      <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-md bg-emerald-500/15 flex items-center justify-center">
              <LayoutGridIcon className="h-3.5 w-3.5 text-emerald-500" />
            </div>
            {parsedTable ? "Edit Table" : "Insert Table"}
          </DialogTitle>
          <DialogDescription>
            {parsedTable
              ? "Modify the table structure and cell contents"
              : "Configure and insert a markdown table"}
          </DialogDescription>
        </DialogHeader>

        {/* Tab switcher */}
        <div className="flex items-center gap-1 bg-muted/50 rounded-lg p-0.5 mt-1">
          <button
            className={cn(
              "flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-150",
              activeTab === "builder"
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => setActiveTab("builder")}
          >
            Table Builder
          </button>
          {!parsedTable && (
            <button
              className={cn(
                "flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-150",
                activeTab === "templates"
                  ? "bg-background shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
              onClick={() => setActiveTab("templates")}
            >
              Quick Templates
            </button>
          )}
        </div>

        <ScrollArea className="flex-1">
          <div className="pr-3">
            {activeTab === "templates" && !parsedTable ? (
              /* Quick Templates */
              <div className="space-y-2">
                {QUICK_TEMPLATES.map((template) => (
                  <button
                    key={template.id}
                    className="w-full flex items-start gap-3 p-3 rounded-lg border border-border/60 hover:border-emerald-500/40 hover:bg-emerald-500/5 transition-all duration-150 text-left group"
                    onClick={() => handleApplyTemplate(template)}
                  >
                    <div className="h-9 w-9 rounded-md bg-muted/70 flex items-center justify-center shrink-0 text-muted-foreground group-hover:text-emerald-500 group-hover:bg-emerald-500/10 transition-all duration-150">
                      {template.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                        {template.name}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        {template.description}
                      </div>
                    </div>
                    <div className="text-[10px] text-muted-foreground/60 shrink-0 mt-1">
                      Click to apply →
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              /* Table Builder */
              <div className="space-y-4">
                {/* Config */}
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-muted-foreground font-medium">Rows:</span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => setRowCount((r) => Math.max(2, r - 1))}
                      disabled={effectiveCells.length <= 2}
                    >
                      <MinusIcon className="h-3 w-3" />
                    </Button>
                    <span className="w-6 text-center font-mono text-xs font-medium">{effectiveCells.length}</span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-6 w-6"
                      onClick={addRow}
                      disabled={effectiveCells.length >= 20}
                    >
                      <PlusIcon className="h-3 w-3" />
                    </Button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-muted-foreground font-medium">Cols:</span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => setColCount((c) => Math.max(2, c - 1))}
                      disabled={colCount <= 2}
                    >
                      <MinusIcon className="h-3 w-3" />
                    </Button>
                    <span className="w-6 text-center font-mono text-xs font-medium">{colCount}</span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-6 w-6"
                      onClick={addColumn}
                      disabled={colCount >= 10}
                    >
                      <PlusIcon className="h-3 w-3" />
                    </Button>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs cursor-pointer font-medium">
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
                <div className="border rounded-lg overflow-hidden shadow-sm">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-muted/60">
                        <th className="w-6 border-r border-border/40" />
                        {Array.from({ length: colCount }).map((_, ci) => (
                          <th key={ci} className="border-r border-border/40 last:border-r-0 p-0">
                            <div className="flex items-center">
                              {/* Alignment button */}
                              <button
                                className="flex-1 h-7 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors duration-150"
                                onClick={() => cycleAlignment(ci)}
                                title={`Alignment: ${effectiveAlignments[ci]}`}
                              >
                                <AlignmentIcon align={effectiveAlignments[ci]} />
                              </button>
                              {/* Column type button */}
                              {hasHeader && (
                                <button
                                  className="h-7 w-6 flex items-center justify-center text-[9px] text-muted-foreground/60 hover:text-foreground hover:bg-accent/50 transition-colors duration-150 border-l border-border/30 font-mono"
                                  onClick={() => cycleColumnType(ci)}
                                  title={`Type: ${effectiveColumnTypes[ci]}`}
                                >
                                  {COLUMN_TYPE_ICONS[effectiveColumnTypes[ci]]}
                                </button>
                              )}
                            </div>
                          </th>
                        ))}
                        <th className="w-6" />
                      </tr>
                    </thead>
                    <tbody>
                      {effectiveCells.map((row, ri) => (
                        <tr key={ri} className="group">
                          <td className="border-r border-border/40 text-center text-[10px] text-muted-foreground py-1 bg-muted/30 font-mono">
                            {hasHeader && ri === 0 ? "H" : ri}
                          </td>
                          {row.map((cell, ci) => (
                            <td key={ci} className="border-r border-border/40 last:border-r-0 p-0">
                              <input
                                type="text"
                                value={cell}
                                onChange={(e) => updateCell(ri, ci, e.target.value)}
                                className="w-full h-7 px-2 text-xs bg-transparent focus:outline-none focus:bg-accent/30 border-0 transition-colors duration-100"
                                placeholder={hasHeader && ri === 0 ? `Col ${ci + 1}` : ""}
                              />
                            </td>
                          ))}
                          <td className="p-0.5">
                            {effectiveCells.length > 2 && (
                              <button
                                className="h-6 w-6 flex items-center justify-center text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive transition-all duration-150 rounded"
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
                  <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Markdown Preview
                  </div>
                  <pre className="bg-muted/40 border border-border/40 rounded-lg p-3 text-xs font-mono overflow-x-auto max-h-36 overflow-y-auto whitespace-pre text-foreground/80">
                    {markdown}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Actions */}
        <div className="flex justify-between gap-2 pt-2 border-t border-border/50 mt-1 shrink-0">
          <Button variant="ghost" onClick={() => setActiveTab("templates")} className="text-muted-foreground">
            {!parsedTable && activeTab === "builder" && "← Templates"}
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleInsert} className="shadow-sm">
              {parsedTable ? "Apply" : "Insert Table"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
