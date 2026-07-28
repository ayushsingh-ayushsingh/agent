"use client";
import { useMemo } from "react";
import { compressToEncodedURIComponent } from "lz-string";

function buildNotebook() {
  // Key fix: each cell declares its deps as params and returns what others need.
  // mo must be imported inside a cell, returned, then accepted as a param downstream.
  return `
import marimo as mo
app = mo.App()

@app.cell
def __():
    import marimo as mo
    import numpy as np
    import matplotlib.pyplot as plt
    return mo, np, plt

@app.cell
def __(np, plt):
    x = np.linspace(0, 10, 300)
    y = np.sin(x)
    fig, ax = plt.subplots(figsize=(6, 3))
    ax.plot(x, y)
    ax.set_title("Client Generated Notebook")
    plt.show()
    return fig

@app.cell
def __(mo):
    mo.md("# Hello from Next.js!")
    return

if __name__ == "__main__":
    app.run()
`;
}

export default function MarimoEmbed() {
  const src = useMemo(() => {
    const notebook = buildNotebook();
    const compressed = compressToEncodedURIComponent(notebook);
    // Fix: use marimo.app (not molab.marimo.io) for the WASM playground
    return `https://marimo.app/l/wasm?embed=true&mode=edit#code/${compressed}`;
  }, []);

  return (
    <div className="py-4 mx-auto max-w-6xl w-full">
      <p className="dark:block hidden text-xs p-4 pt-0 text-muted-foreground">
        <span className="font-bold">Note:</span> Colors are inverted and muted
        in dark mode. Image or Video related tasks must be done in light mode.
      </p>
      <div className="border rounded-xl h-150 overflow-hidden shadow-foreground/8 shadow-[4px_4px_0px_0px]">
        <iframe
          src={src}
          sandbox="allow-scripts allow-same-origin allow-downloads allow-popups allow-forms allow-modals"
          allow="microphone"
          allowFullScreen
          width="100%"
          height="600px"
          className="dark:invert dark:saturate-90 dark:contrast-80 dark:hue-rotate-180"
          loading="lazy"
        />
      </div>
    </div>
  );
}
