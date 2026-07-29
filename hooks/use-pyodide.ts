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
  runSingleCell: (index: number) => Promise<void>;
  deleteCell: (index: number) => void;
  moveCell: (index: number, direction: "up" | "down" | "top" | "bottom") => void;
  updateCellCode: (index: number, code: string) => void;
  addCell: (code: string, afterIndex?: number) => void;
  clearCells: () => void;
  cancelExecution: () => void;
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
  const cellIdCounter = useRef(0);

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
    setCells(codes.map((c, i) => emptyCell(c, i)));
    pyodideManager.resetCancel();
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

  const runSingleCell = useCallback(async (index: number) => {
    const cell = cells[index];
    if (!cell || isExecuting) return;
    setIsExecuting(true);
    pyodideManager.resetCancel();
    setCells((prev) => { const next = [...prev]; next[index] = runningCell(cell.code, index); return next; });
    try {
      const result = await pyodideManager.runCell(cell.code);
      setCells((prev) => { const next = [...prev]; next[index] = { id: `cell-${index}`, code: cell.code, ...result }; return next; });
    } catch (err: any) {
      setCells((prev) => { const next = [...prev]; next[index] = { ...runningCell(cell.code, index), status: "error", error: err?.message || "Execution failed" }; return next; });
    } finally {
      setIsExecuting(false);
    }
  }, [cells, isExecuting]);

  const deleteCell = useCallback((index: number) => {
    setCells((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.map((c, i) => ({ ...c, id: `cell-${i}` }));
    });
  }, []);

  const moveCell = useCallback((index: number, direction: "up" | "down" | "top" | "bottom") => {
    setCells((prev) => {
      const next = [...prev];
      let newIndex = index;
      if (direction === "up" && index > 0) {
        [next[index - 1], next[index]] = [next[index], next[index - 1]];
        newIndex = index - 1;
      } else if (direction === "down" && index < next.length - 1) {
        [next[index], next[index + 1]] = [next[index + 1], next[index]];
        newIndex = index + 1;
      } else if (direction === "top" && index > 0) {
        const [item] = next.splice(index, 1);
        next.unshift(item);
        newIndex = 0;
      } else if (direction === "bottom" && index < next.length - 1) {
        const [item] = next.splice(index, 1);
        next.push(item);
        newIndex = next.length - 1;
      }
      return next.map((c, i) => ({ ...c, id: `cell-${i}` }));
    });
  }, []);

  const updateCellCode = useCallback((index: number, code: string) => {
    setCells((prev) => {
      if (index >= prev.length) return prev;
      const next = [...prev];
      next[index] = { ...next[index], code };
      return next;
    });
  }, []);

  const addCell = useCallback((code: string, afterIndex?: number) => {
    cellIdCounter.current += 1;
    const id = cellIdCounter.current;
    setCells((prev) => {
      const newCell = emptyCell(code, id);
      if (afterIndex === undefined) {
        return [...prev, newCell];
      }
      const next = [...prev];
      next.splice(afterIndex + 1, 0, newCell);
      return next.map((c, i) => ({ ...c, id: `cell-${i}` }));
    });
  }, []);

  const cancelExecution = useCallback(() => {
    pyodideManager.cancel();
    setIsExecuting(false);
    setCells((prev) => prev.map((c) => {
      if (c.status === "running") {
        return { ...c, status: "idle" as const };
      }
      return c;
    }));
  }, []);

  const clearCells = useCallback(() => { setCells([]); setError(null); }, []);

  const installPackage = useCallback(async (pkg: string) => {
    setProgress(`Installing ${pkg}...`);
    await pyodideManager.installPackage(pkg);
    setProgress("Ready");
  }, []);

  return {
    isLoading, isReady, error, progress, cells,
    runAll, runSingleCell, deleteCell, moveCell, updateCellCode, addCell,
    clearCells, cancelExecution, installPackage, isExecuting,
  };
}