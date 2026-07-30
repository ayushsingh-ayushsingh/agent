"use client";

import type { MimeBundle } from "@/lib/pyodide-manager";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Markdown } from "@/components/ui/markdown";
import { AlertTriangle, XCircle } from "lucide-react";

function hasScripts(html: string): boolean {
  return /<script[\s>/]/i.test(html);
}

const separator = "border-t border-border/40";

function StdoutOutput({ text }: { text: string }) {
  return (
    <div className={`${separator} px-4 py-2`}>
      <pre className="text-sm font-mono whitespace-pre-wrap">{text}</pre>
    </div>
  );
}

function ImageOutput({ data, mimeType }: { data: string; mimeType: string }) {
  return (
    <div className="flex justify-center">
      <img
        src={`data:${mimeType};base64,${data}`}
        alt="Cell output"
        className="max-w-full h-auto rounded-md dark:invert hue-rotate-180 w-full"
      />
    </div>
  );
}

function SvgOutput({ data }: { data: string }) {
  return (
    <div
      className="px-4 py-2 flex justify-center [&_svg]:max-w-full [&_svg]:h-auto"
      dangerouslySetInnerHTML={{ __html: data }}
    />
  );
}

function HtmlOutput({ data, id }: { data: string; id: string }) {
  if (hasScripts(data)) {
    return (
      <div>
        <iframe
          srcDoc={data}
          sandbox="allow-scripts allow-same-origin"
          className="w-full border-0 min-h-[300px] max-h-[60vh] dark:invert hue-rotate-180"
          style={{ height: "auto", aspectRatio: "16/10" }}
          title={`html-${id}`}
        />
      </div>
    );
  }
  return (
    <div
      className="p-2 max-w-full overflow-auto"
      dangerouslySetInnerHTML={{ __html: data }}
    />
  );
}

function MarkdownOutput({ data }: { data: string }) {
  return (
    <div className="px-2 prose dark:prose-invert max-w-none">
      <Markdown>{data}</Markdown>
    </div>
  );
}

function VideoOutput({ data, mimeType }: { data: string; mimeType: string }) {
  return (
    <div className="flex justify-center">
      <video controls className="max-w-full">
        <source src={`data:${mimeType};base64,${data}`} type={mimeType} />
      </video>
    </div>
  );
}

function AudioOutput({ data, mimeType }: { data: string; mimeType: string }) {
  return (
    <div className="p-2">
      <audio controls className="w-full">
        <source src={`data:${mimeType};base64,${data}`} type={mimeType} />
      </audio>
    </div>
  );
}

function LatexOutput({ data }: { data: string }) {
  return (
    <div className="p-2 text-muted-foreground italic">
      [LaTeX: {data.slice(0, 200)}]{data.length > 200 ? "..." : ""}
    </div>
  );
}

function JavaScriptOutput({ data }: { data: string }) {
  return (
    <div className="p-2">
      <iframe
        srcDoc={`<!DOCTYPE html><html><body><script>${data}<\/script></body></html>`}
        sandbox="allow-scripts"
        className="w-full border-0 rounded-md"
        style={{ height: "200px" }}
        title="JavaScript output"
      />
    </div>
  );
}

function PlainTextOutput({ data }: { data: string }) {
  return (
    <div className="p-2">
      <pre className="text-sm font-mono whitespace-pre-wrap">{data}</pre>
    </div>
  );
}

const MIME_RENDERERS: Array<{
  types: string[];
  render: (data: string, mimeType: string, id: string) => React.ReactNode;
}> = [
  {
    types: ["image/png", "image/jpeg", "image/gif", "image/webp"],
    render: (d, m) => <ImageOutput data={d} mimeType={m} />,
  },
  { types: ["image/svg+xml"], render: (d) => <SvgOutput data={d} /> },
  {
    types: ["text/html", "text/vnd.plotly.v1+html"],
    render: (d, _m, id) => <HtmlOutput data={d} id={id} />,
  },
  { types: ["text/markdown"], render: (d) => <MarkdownOutput data={d} /> },
  {
    types: ["video/mp4", "video/webm", "video/ogg"],
    render: (d, m) => <VideoOutput data={d} mimeType={m} />,
  },
  {
    types: ["audio/wav", "audio/mpeg", "audio/ogg", "audio/webm"],
    render: (d, m) => <AudioOutput data={d} mimeType={m} />,
  },
  {
    types: ["application/javascript"],
    render: (d) => <JavaScriptOutput data={d} />,
  },
  { types: ["text/latex"], render: (d) => <LatexOutput data={d} /> },
  { types: ["text/plain"], render: (d) => <PlainTextOutput data={d} /> },
];

function MimeBundleRenderer({
  bundle,
  id,
}: {
  bundle: MimeBundle;
  id: string;
}) {
  for (const { types, render } of MIME_RENDERERS) {
    for (const mimeType of types) {
      const data = bundle[mimeType];
      if (data !== undefined && data !== null) {
        return <>{render(data, mimeType, id)}</>;
      }
    }
  }
  return null;
}

export interface NotebookOutputProps {
  displayData: MimeBundle[];
  output: string;
  stderr: string;
  error: string | null;
}

export function NotebookOutput({
  displayData,
  output,
  stderr,
  error,
}: NotebookOutputProps) {
  const hasContent = output || displayData.length > 0 || stderr || error;
  if (!hasContent) return null;

  return (
    <div>
      {output && <StdoutOutput text={output} />}
      {displayData.map((bundle, i) => (
        <MimeBundleRenderer key={i} bundle={bundle} id={`b-${i}`} />
      ))}
      {stderr && (
        <div className={`${separator} p-3`}>
          <Alert variant="warning">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Warning</AlertTitle>
            <AlertDescription>
              <pre className="text-sm whitespace-pre-wrap font-mono">
                {stderr}
              </pre>
            </AlertDescription>
          </Alert>
        </div>
      )}
      {error && (
        <div className={`${separator} p-3`}>
          <Alert variant="error">
            <XCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              <pre className="text-sm whitespace-pre-wrap font-mono text-destructive">
                {error}
              </pre>
            </AlertDescription>
          </Alert>
        </div>
      )}
    </div>
  );
}
