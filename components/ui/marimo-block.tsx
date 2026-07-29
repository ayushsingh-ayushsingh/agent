"use client";

import { useMemo, useState } from "react";
import { compressToEncodedURIComponent } from "lz-string";
import { CodeBlock, CodeBlockCode, CodeBlockGroup } from "./code-block";
import { Button } from "./button";
import { Check, Copy, AlertTriangle, Atom } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

const MARIMO_SIZE_LIMIT = 14 * 1024; // 14 kb in characters

interface MarimoBlockProps {
  code: string;
  className?: string;
}

export function MarimoBlock({ code, className }: MarimoBlockProps) {
  const { theme } = useTheme();
  const [copied, setCopied] = useState(false);

  const { src, tooLarge, compressedSize } = useMemo(() => {
    const trimmed = (code ?? "").trim();
    const compressed = compressToEncodedURIComponent(trimmed);
    const tooLarge = compressed.length >= MARIMO_SIZE_LIMIT;
    const src = tooLarge
      ? ""
      : `https://marimo.app/l/wasm?embed=true&mode=read#code/${compressed}`;
    return { src, tooLarge, compressedSize: compressed.length };
  }, [code]);

  const handleCopy = () => {
    navigator.clipboard.writeText(code.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Fallback: too large to embed
  if (tooLarge) {
    return (
      <div className={cn("w-full my-4 space-y-2", className)}>
        <div className="flex items-center gap-2 rounded-md border border-yellow-500/30 bg-yellow-500/10 px-3 py-2 text-xs text-yellow-700 dark:text-yellow-400">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>
            Notebook too large to embed live (
            {Math.round(compressedSize / 1024)}
            kb compressed, limit 14kb). Showing source instead.
          </span>
        </div>
        <CodeBlock>
          <CodeBlockGroup className="border-border border-b px-2 py-1">
            <div className="flex items-center gap-2">
              <div className="bg-primary/10 text-primary rounded px-2 py-1 text-xs font-medium">
                marimo
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleCopy}
            >
              {copied ? (
                <Check className="h-4 w-4 text-green-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </CodeBlockGroup>
          <CodeBlockCode
            code={code.trim()}
            language="python"
            theme={theme === "light" ? "github-light" : "github-dark"}
            className="dark:[&_pre]:bg-background!"
          />
        </CodeBlock>
      </div>
    );
  }

  return (
    <div className={cn("w-full my-4", className)}>
      <div className="border rounded-xl overflow-hidden shadow-foreground/8 shadow-[4px_4px_0px_0px]">
        {/* Header bar */}
        <div className="border-b border-border bg-muted/50 px-3 py-1.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Atom className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground font-medium">
              marimo notebook
            </span>
            <span className="text-xs text-muted-foreground/50">
              · {Math.round((compressedSize / 1024) * 10) / 10}kb
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={handleCopy}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-green-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
        <iframe
          src={src!}
          sandbox="allow-scripts allow-same-origin allow-downloads allow-popups allow-forms allow-modals"
          allow="microphone"
          allowFullScreen
          width="100%"
          height="520px"
          className="dark:invert dark:saturate-90 dark:contrast-80 dark:hue-rotate-180"
          loading="lazy"
          title="Marimo Notebook"
        />
      </div>
    </div>
  );
}
