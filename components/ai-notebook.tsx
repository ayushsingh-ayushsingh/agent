// components/ai-notebook.tsx
"use client";

import { useState, useEffect } from "react";
import {
  Provider as MarimoProvider,
  CellEditor,
  CellOutput,
  CellRunButton,
} from "@marimo-team/blocks";

// IMPORT THIS: Required for Marimo's internal styles (CodeMirror, buttons, etc.)
// import "@marimo-team/blocks/dist/style.css";

export default function AiNotebook({
  aiGeneratedCode,
}: {
  aiGeneratedCode: string;
}) {
  const [code, setCode] = useState(aiGeneratedCode);

  useEffect(() => {
    setCode(aiGeneratedCode);
  }, [aiGeneratedCode]);

  return (
    <div className="border rounded-lg p-4 bg-white shadow-sm">
      <MarimoProvider
        // FIX: Provide the DIRECTORY URL (with trailing slash) OR remove this prop entirely!
        pyodideUrl="https://cdn.jsdelivr.net/pyodide/v0.26.2/full/"
        dependencies={["numpy", "matplotlib", "pandas"]}
        onReady={() => console.log("Pyodide engine loaded!")}
        onError={(err) => console.error("❌ Pyodide failed:", err)}
      >
        <div className="flex flex-col gap-3">
          {/* The Editor: Added onChange to make it interactive */}
          {/*<CellEditor id="ai-runtime-cell" code={code} onChange={setCode} />*/}
          <CellEditor id="ai-runtime-cell" code={code} />

          {/* The Output Area */}
          <div className="min-h-50 border rounded p-2 bg-gray-50 flex items-center justify-center">
            <CellOutput id="ai-runtime-cell" />
          </div>

          {/* The Run Button */}
          <div className="flex justify-end">
            <CellRunButton
              id="ai-runtime-cell"
              onExecutionComplete={(err) => {
                if (err) console.error("AI Code Error:", err);
                else console.log("Execution successful!");
              }}
            />
          </div>
        </div>
      </MarimoProvider>
    </div>
  );
}
