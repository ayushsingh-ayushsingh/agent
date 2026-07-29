"use client";

import { useEffect } from "react";
import { usePyodide } from "@/hooks/use-pyodide";
import type { CellResult } from "@/lib/pyodide-manager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CodeBlockCode } from "@/components/ui/code-block";
import { NotebookOutput } from "@/components/notebook-output";
import { Loader2, Play, Trash2, Terminal, CheckCircle2, XCircle, Clock, Package } from "lucide-react";
import { useTheme } from "next-themes";

export interface PyodideNotebookProps {
  codeCells: string[];
  autoRun?: boolean;
  title?: string;
}

export function PyodideNotebook({ codeCells, autoRun = true, title = "Python Notebook" }: PyodideNotebookProps) {
  const { isLoading, isReady, error, progress, cells, runAll, clearCells, isExecuting } = usePyodide();

  useEffect(() => {
    if (isReady && autoRun && codeCells.length > 0 && cells.length === 0) {
      runAll(codeCells);
    }
  }, [isReady, autoRun, codeCells, cells.length, runAll]);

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
          <Button variant="outline" size="sm" onClick={() => runAll(codeCells)} disabled={isExecuting || !isReady}>
            {isExecuting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Run All
          </Button>
          <Button variant="ghost" size="sm" onClick={clearCells} disabled={isExecuting}>
            <Trash2 className="h-4 w-4" />
            Clear
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {cells.length === 0 && !isExecuting && (
          <div className="text-center text-muted-foreground py-8">Press "Run All" to execute the Python code cells.</div>
        )}
        {cells.map((cell, idx) => (
          <CellView key={cell.id} index={idx} cell={cell} />
        ))}
      </CardContent>
    </Card>
  );
}

function CellView({ index, cell }: { index: number; cell: CellResult }) {
  const { theme } = useTheme()
  return (
    <div className="border rounded-lg overflow-hidden">
      <div className="bg-muted/50 px-4 py-2 flex items-center justify-between border-b">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-muted-foreground">In [{index + 1}]:</span>
          {cell.status === "running" && <Badge variant="outline" className="text-xs"><Loader2 className="h-3 w-3 animate-spin" />Running</Badge>}
          {cell.status === "success" && <Badge variant="success" className="text-xs"><CheckCircle2 className="h-3 w-3" />Done</Badge>}
          {cell.status === "error" && <Badge variant="destructive" className="text-xs"><XCircle className="h-3 w-3" />Error</Badge>}
        </div>
        {cell.executionTimeMs > 0 && (
          <span className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />{cell.executionTimeMs}ms</span>
        )}
      </div>
      <div className="max-h-96 overflow-y-auto">
        <div className="overflow-x-auto">
          <CodeBlockCode code={cell.code} language="python" theme={theme === "light" ? "github-light" : "github-dark"} />
        </div>
      </div>
      {(cell.output || cell.displayData?.length > 0 || cell.stderr || cell.error) && (
        <NotebookOutput
          displayData={cell.displayData || []}
          output={cell.output}
          stderr={cell.stderr || ""}
          error={cell.error}
        />
      )}
    </div>
  );
}
