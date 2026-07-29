"use client";

import { useEffect, useState, useCallback } from "react";
import { usePyodide } from "@/hooks/use-pyodide";
import type { CellResult } from "@/lib/pyodide-manager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CodeBlockCode } from "@/components/ui/code-block";
import { NotebookOutput } from "@/components/notebook-output";
import {
  Loader2, Play, Square, Trash2, Terminal, CheckCircle2, XCircle,
  Clock, Package, ChevronUp, ChevronDown, ChevronsUp, ChevronsDown,
  Pencil, Plus,
} from "lucide-react";
import { useTheme } from "next-themes";
import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import { oneDark } from "@codemirror/theme-one-dark";

export interface PyodideNotebookProps {
  codeCells: string[];
  autoRun?: boolean;
  title?: string;
}

export function PyodideNotebook({ codeCells, autoRun = true, title = "Python Notebook" }: PyodideNotebookProps) {
  const {
    isLoading, isReady, error, progress, cells,
    runAll, runSingleCell, deleteCell, moveCell, updateCellCode, addCell,
    clearCells, cancelExecution, installPackage, isExecuting,
  } = usePyodide();

  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const hasCells = cells.length > 0;

  useEffect(() => {
    if (isReady && autoRun && codeCells.length > 0 && cells.length === 0) {
      runAll(codeCells);
    }
  }, [isReady, autoRun, codeCells, cells.length, runAll]);

  const handleToggleEdit = useCallback((index: number) => {
    setEditingIndex((prev) => prev === index ? null : index);
  }, []);

  const handleAddCell = useCallback(() => {
    addCell("# New cell", cells.length > 0 ? cells.length - 1 : undefined);
  }, [addCell, cells.length]);

  if (isLoading) {
    return (
      <Card className="w-full max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Package className="h-4 w-4" />
            {progress}
          </div>
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error && !isReady) {
    return (
      <Card className="w-full max-w-4xl mx-auto border-destructive">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <XCircle className="h-5 w-5" />
            Failed to Load Python Runtime
          </CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="bg-muted p-4 rounded-md text-sm overflow-auto text-destructive">{error}</pre>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Terminal className="h-5 w-5" />
          {title}
          {isReady && <Badge variant="secondary" className="ml-2">Pyodide 314.0.3</Badge>}
        </CardTitle>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => runAll(cells.map((c) => c.code))} disabled={isExecuting || !isReady || cells.length === 0}>
            {isExecuting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Run All
          </Button>
          <Button variant="outline" size="sm" onClick={handleAddCell} disabled={!isReady}>
            <Plus className="h-4 w-4" />
            Add Cell
          </Button>
          <Button variant="ghost" size="sm" onClick={clearCells} disabled={isExecuting}>
            <Trash2 className="h-4 w-4" />
            Clear
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {cells.length === 0 && !isExecuting && (
          <div className="text-center text-muted-foreground py-8">
            <Button variant="outline" size="sm" onClick={() => runAll(codeCells)} disabled={!isReady}>
              <Play className="h-4 w-4 mr-2" />
              Run All to execute the Python code cells
            </Button>
          </div>
        )}
        {cells.map((cell, idx) => (
          <CellView
            key={cell.id}
            index={idx}
            cell={cell}
            totalCells={cells.length}
            isEditing={editingIndex === idx}
            isExecuting={isExecuting}
            onRun={runSingleCell}
            onStop={cancelExecution}
            onDelete={deleteCell}
            onMove={moveCell}
            onToggleEdit={handleToggleEdit}
            onCodeChange={updateCellCode}
          />
        ))}
      </CardContent>
    </Card>
  );
}

interface CellViewProps {
  index: number;
  cell: CellResult;
  totalCells: number;
  isEditing: boolean;
  isExecuting: boolean;
  onRun: (index: number) => void;
  onStop: () => void;
  onDelete: (index: number) => void;
  onMove: (index: number, direction: "up" | "down" | "top" | "bottom") => void;
  onToggleEdit: (index: number) => void;
  onCodeChange: (index: number, code: string) => void;
}

function CellView({
  index, cell, totalCells, isEditing, isExecuting,
  onRun, onStop, onDelete, onMove, onToggleEdit, onCodeChange,
}: CellViewProps) {
  const { theme } = useTheme();
  const isRunning = cell.status === "running";
  const hasOutput = !!(cell.output || cell.displayData?.length > 0 || cell.stderr || cell.error);

  return (
    <div className="border rounded-lg overflow-hidden">
      <div className="bg-muted/50 px-3 py-1.5 flex items-center justify-between border-b">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-muted-foreground">In [{index + 1}]:</span>
          {cell.status === "running" && <Badge variant="outline" className="text-xs gap-1"><Loader2 className="h-3 w-3 animate-spin" />Running</Badge>}
          {cell.status === "success" && <Badge variant="success" className="text-xs gap-1"><CheckCircle2 className="h-3 w-3" />Done</Badge>}
          {cell.status === "error" && <Badge variant="destructive" className="text-xs gap-1"><XCircle className="h-3 w-3" />Error</Badge>}
          {cell.status === "idle" && <Badge variant="outline" className="text-xs">Idle</Badge>}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onRun(index)}
            disabled={isExecuting || !isEditing && isRunning}
            className="p-1 rounded hover:bg-muted-foreground/10 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
            title="Run cell"
          >
            <Play className="h-3.5 w-3.5" />
          </button>
          {isRunning && (
            <button
              onClick={onStop}
              className="p-1 rounded hover:bg-destructive/10 text-destructive transition-colors"
              title="Stop execution"
            >
              <Square className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            onClick={() => onDelete(index)}
            disabled={isExecuting}
            className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive disabled:opacity-30 transition-colors"
            title="Delete cell"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          {cell.executionTimeMs > 0 && (
            <span className="text-xs text-muted-foreground flex items-center gap-1 ml-1"><Clock className="h-3 w-3" />{cell.executionTimeMs}ms</span>
          )}
        </div>
      </div>
      <div className="flex">
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <div className="border-b border-border/40">
              <CodeMirror
                value={cell.code}
                height="auto"
                theme={theme === "light" ? undefined : oneDark}
                extensions={[python()]}
                onChange={(val) => onCodeChange(index, val)}
                basicSetup={{ lineNumbers: true, foldGutter: true, indentOnInput: true }}
                className="text-sm"
              />
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto border-b border-border/40">
              <div className="overflow-x-auto">
                <CodeBlockCode code={cell.code} language="python" theme={theme === "light" ? "github-light" : "github-dark"} />
              </div>
            </div>
          )}
          {hasOutput && (
            <NotebookOutput
              displayData={cell.displayData || []}
              output={cell.output}
              stderr={cell.stderr || ""}
              error={cell.error}
            />
          )}
        </div>
        <div className="flex flex-col items-center gap-0.5 py-2 px-1.5 border-l bg-muted/20">
          <button
            onClick={() => onMove(index, "top")}
            disabled={index === 0 || isExecuting}
            className="p-1 rounded hover:bg-muted-foreground/10 text-muted-foreground hover:text-foreground disabled:opacity-20 transition-colors"
            title="Move to top"
          >
            <ChevronsUp className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onMove(index, "up")}
            disabled={index === 0 || isExecuting}
            className="p-1 rounded hover:bg-muted-foreground/10 text-muted-foreground hover:text-foreground disabled:opacity-20 transition-colors"
            title="Move up"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onToggleEdit(index)}
            className={`p-1.5 rounded transition-colors my-1 ${
              isEditing
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted-foreground/10 text-muted-foreground hover:text-foreground"
            }`}
            title={isEditing ? "Exit edit mode" : "Edit code"}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            onClick={() => onMove(index, "down")}
            disabled={index === totalCells - 1 || isExecuting}
            className="p-1 rounded hover:bg-muted-foreground/10 text-muted-foreground hover:text-foreground disabled:opacity-20 transition-colors"
            title="Move down"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onMove(index, "bottom")}
            disabled={index === totalCells - 1 || isExecuting}
            className="p-1 rounded hover:bg-muted-foreground/10 text-muted-foreground hover:text-foreground disabled:opacity-20 transition-colors"
            title="Move to bottom"
          >
            <ChevronsDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}