"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { pyodideManager, type CellResult } from "@/lib/pyodide-manager";

export interface UsePyodideReturn {
  isLoading: boolean;
  isReady: boolean;
  error: string | null;
  progress: string;
  cells: CellResult[];
  runAll: (codes: string[]) => Promise<void>;
  runCell: (code: string, index?: number) => Promise<void>;
  clearCells: () => void;
  installPackage: (pkg: string) => Promise<void>;
  isExecuting: boolean;
}

function emptyCell(code: string, i: number): CellResult {
  return {
    id: `cell-${i}`, code, output: "", error: null, stderr: "",
    status: "idle", executionTimeMs: 0, displayData: [],
  };
}

function runningCell(code: string, i: number): CellResult {
  return {
    id: `cell-${i}`, code, output: "", error: null, stderr: "",
    status: "running", executionTimeMs: 0, displayData: [],
  };
}

export function usePyodide(): UsePyodideReturn {
  const [isLoading, setIsLoading] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState("Initializing...");
  const [cells, setCells] = useState<CellResult[]>([]);
  const [isExecuting, setIsExecuting] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    pyodideManager
      .load((msg) => { if (mounted.current) setProgress(msg); })
      .then(() => { if (mounted.current) { setIsLoading(false); setIsReady(true); } })
      .catch((err) => { if (mounted.current) { setIsLoading(false); setError(err?.message || "Failed to load Pyodide"); } });
    return () => { mounted.current = false; };
  }, []);

  const runAll = useCallback(async (codes: string[]) => {
    setIsExecuting(true);
    setCells(codes.map(emptyCell));
    try {
      await pyodideManager.runAll(codes, (index, result) => {
        setCells((prev) => { const next = [...prev]; next[index] = result; return next; });
      });
    } catch (err: any) {
      setError(err?.message || "Execution failed");
    } finally {
      setIsExecuting(false);
    }
  }, []);

  const runCell = useCallback(async (code: string, index = 0) => {
    setIsExecuting(true);
    setCells((prev) => { const next = [...prev]; next[index] = runningCell(code, index); return next; });
    try {
      const result = await pyodideManager.runCell(code);
      setCells((prev) => { const next = [...prev]; next[index] = { id: `cell-${index}`, code, ...result }; return next; });
    } catch (err: any) {
      setCells((prev) => { const next = [...prev]; next[index] = { ...runningCell(code, index), status: "error", error: err?.message || "Execution failed" }; return next; });
    } finally {
      setIsExecuting(false);
    }
  }, []);

  const clearCells = useCallback(() => { setCells([]); setError(null); }, []);
  const installPackage = useCallback(async (pkg: string) => { setProgress(`Installing ${pkg}...`); await pyodideManager.installPackage(pkg); setProgress("Ready"); }, []);

  return { isLoading, isReady, error, progress, cells, runAll, runCell, clearCells, installPackage, isExecuting };
}
