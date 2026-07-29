"use client";

export type MimeBundle = Record<string, string>;

export interface CellResult {
  id: string;
  code: string;
  output: string;
  error: string | null;
  stderr: string;
  status: "idle" | "running" | "success" | "error";
  executionTimeMs: number;
  displayData: MimeBundle[];
}

type PyodideType = {
  loadPackage: (name: string) => Promise<void>;
  loadPackagesFromImports: (code: string) => Promise<void>;
  runPythonAsync: (code: string) => Promise<any>;
  runPython: (code: string) => any;
  pyimport: (name: string) => any;
  globals: any;
};

type LoadPyodideFn = (opts: {
  indexURL: string;
  stdout: (msg: string) => void;
  stderr: (msg: string) => void;
}) => Promise<PyodideType>;

const PROLOGUE = `
___display_data___ = []
import sys as ___sys___
import base64 as ___base64___
import io as ___io___

def ___make_bundle___(obj):
    try:
        mod = getattr(type(obj), '__module__', '')
        if 'plotly' in mod and hasattr(obj, 'to_html'):
            import plotly.io as ___pio___
            html = ___pio___.to_html(obj, include_plotlyjs='cdn', full_html=False)
            if html:
                return {'text/html': html}
    except Exception:
        pass
    bundle = {}
    try:
        if hasattr(obj, '_repr_mimebundle_'):
            result = obj._repr_mimebundle_()
            if isinstance(result, dict):
                bundle = dict(result)
            elif isinstance(result, (tuple, list)) and len(result) > 0:
                bundle = dict(result[0])
    except Exception:
        pass
    if bundle:
        if 'text/vnd.plotly.v1+html' in bundle:
            bundle['text/html'] = bundle['text/vnd.plotly.v1+html']
        try:
            if hasattr(obj, '_repr_html_') and 'text/html' not in bundle:
                html = obj._repr_html_()
                if html:
                    bundle['text/html'] = html
        except Exception:
            pass
    if not bundle:
        for attr, mime in [
            ('_repr_html_', 'text/html'),
            ('_repr_markdown_', 'text/markdown'),
            ('_repr_svg_', 'image/svg+xml'),
            ('_repr_png_', 'image/png'),
            ('_repr_jpeg_', 'image/jpeg'),
            ('_repr_video_', 'video/mp4'),
            ('_repr_audio_', 'audio/wav'),
            ('_repr_latex_', 'text/latex'),
            ('_repr_json_', 'application/json'),
            ('_repr_javascript_', 'application/javascript'),
        ]:
            if hasattr(obj, attr):
                try:
                    data = getattr(obj, attr)()
                    if data is not None:
                        bundle[mime] = data
                except Exception:
                    pass
    if not bundle:
        bundle['text/plain'] = repr(obj)
    return bundle

def ___encode_bundle___(bundle):
    encoded = {}
    for mime, data in bundle.items():
        if isinstance(data, bytes):
            encoded[mime] = ___base64___.b64encode(data).decode('ascii')
        elif data is not None:
            encoded[mime] = str(data)
    return encoded

def ___display_hook___(value):
    if value is None:
        return
    try:
        bundle = ___make_bundle___(value)
        encoded = ___encode_bundle___(bundle)
        ___display_data___.append(encoded)
    except Exception:
        pass

___sys___.displayhook = ___display_hook___

def display(*objs, **kwargs):
    for obj in objs:
        ___display_hook___(obj)

def ___capture_mpl_figs___():
    import matplotlib.pyplot as ___plt___
    for fig_num in ___plt___.get_fignums():
        fig = ___plt___.figure(fig_num)
        ___buf___ = ___io___.BytesIO()
        fig.savefig(___buf___, format='png', bbox_inches='tight')
        ___buf___.seek(0)
        ___img_b64___ = ___base64___.b64encode(___buf___.read()).decode('ascii')
        ___display_data___.append({'image/png': ___img_b64___, 'text/plain': f'<Figure {fig_num}>'})
    ___plt___.close('all')

try:
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as ___plt___
    ___orig_show___ = ___plt___.show
    def ___patched_show___(*args, **kwargs):
        ___capture_mpl_figs___()
    ___plt___.show = ___patched_show___
except Exception:
    pass

try:
    import IPython.display as ___ipd___
    ___orig_ipython_display___ = ___ipd___.display
    def ___patched_ipython_display___(*objs, **kwargs):
        for obj in objs:
            ___display_hook___(obj)
    ___ipd___.display = ___patched_ipython_display___
except Exception:
    pass
`;

let globalPyodide: PyodideType | null = null;
let globalInitPromise: Promise<PyodideType> | null = null;

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
    document.head.appendChild(script);
  });
}

export class PyodideManager {
  private pyodide: PyodideType | null = null;
  private stdoutBuffer: string[] = [];
  private stderrBuffer: string[] = [];
  private cancelled = false;

  cancel(): void {
    this.cancelled = true;
  }

  resetCancel(): void {
    this.cancelled = false;
  }

  get isCancelled(): boolean {
    return this.cancelled;
  }

  async load(onProgress?: (msg: string) => void): Promise<void> {
    if (globalPyodide) {
      this.pyodide = globalPyodide;
      return;
    }
    if (globalInitPromise) {
      this.pyodide = await globalInitPromise;
      return;
    }
    globalInitPromise = this.doLoad(onProgress);
    this.pyodide = await globalInitPromise;
  }

  private async doLoad(onProgress?: (msg: string) => void): Promise<PyodideType> {
    onProgress?.("Loading Pyodide from CDN...");
    await loadScript("https://cdn.jsdelivr.net/pyodide/v314.0.3/full/pyodide.js");
    onProgress?.("Downloading Python runtime (WASM)...");

    const loadPyodideFn = (window as any).loadPyodide as LoadPyodideFn;
    const pyodide = await loadPyodideFn({
      indexURL: "https://cdn.jsdelivr.net/pyodide/v314.0.3/full/",
      stdout: (msg: string) => this.stdoutBuffer.push(msg),
      stderr: (msg: string) => this.stderrBuffer.push(msg),
    });

    onProgress?.("Loading micropip...");
    await pyodide.loadPackage("micropip");
    onProgress?.("Ready");
    globalPyodide = pyodide;
    return pyodide;
  }

  async installPackage(packageName: string): Promise<void> {
    if (!this.pyodide) throw new Error("Pyodide is not loaded");
    const micropip = this.pyodide.pyimport("micropip");
    await micropip.install(packageName);
  }

  private cleanOutput(output: string): string {
    return output.split('\n')
      .filter(line => {
        const t = line.trim();
        if (!t) return false;
        if (/^(Loading |Loaded )/.test(t)) return false;
        if (/ already loaded from/.test(t)) return false;
        if (/^No new packages/.test(t)) return false;
        return true;
      })
      .join('\n');
  }

  private extractDisplayData(): MimeBundle[] {
    if (!this.pyodide) return [];
    try {
      const jsonStr = this.pyodide.runPython(`
import json
___d___ = list(___display_data___)
___display_data___.clear()
json.dumps(___d___)
`);
      return JSON.parse(jsonStr);
    } catch {
      try { this.pyodide?.runPython("___display_data___.clear()"); } catch {}
      return [];
    }
  }

  async runCell(code: string): Promise<Omit<CellResult, "id" | "code">> {
    if (!this.pyodide) throw new Error("Pyodide is not loaded");
    this.stdoutBuffer = [];
    this.stderrBuffer = [];
    const start = performance.now();
    if (this.cancelled) {
      return { output: "", error: null, stderr: "", status: "idle", executionTimeMs: 0, displayData: [] };
    }
    const fullCode = PROLOGUE + "\n" + code;

    try {
      await this.pyodide.loadPackagesFromImports(code);
      if (this.cancelled) throw new Error("Execution cancelled");
      this.stdoutBuffer = [];
      this.stderrBuffer = [];
      const result = await this.pyodide.runPythonAsync(fullCode);

      if (result !== undefined && result !== null) {
        const pendingCount = this.pyodide.runPython("len(___display_data___)");
        if (pendingCount === 0) {
          try {
            this.pyodide.globals.set('___last_val___', result);
            this.pyodide.runPython(`
if ___last_val___ is not None:
    try:
        ___b___ = ___make_bundle___(___last_val___)
        if ___b___:
            ___display_data___.append(___encode_bundle___(___b___))
    except Exception:
        pass
`);
          } catch {}
        }
      }

      const executionTimeMs = Math.round(performance.now() - start);
      const displayData = this.extractDisplayData();
      let output = this.cleanOutput(this.stdoutBuffer.join("\n"));
      if (result !== undefined && result !== null && displayData.length === 0) {
        output += (output ? "\n" : "") + String(result);
      }
      const stderr = this.cleanOutput(this.stderrBuffer.join("\n"));
      return {
        output: output.trim(),
        error: null,
        stderr,
        status: "success",
        executionTimeMs,
        displayData,
      };
    } catch (err: any) {
      const executionTimeMs = Math.round(performance.now() - start);
      const displayData = this.extractDisplayData();
      return {
        output: this.cleanOutput(this.stdoutBuffer.join("\n")).trim(),
        error: err?.message || String(err),
        stderr: this.cleanOutput(this.stderrBuffer.join("\n")),
        status: "error",
        executionTimeMs,
        displayData,
      };
    }
  }

  async runAll(
    codes: string[],
    onCellUpdate?: (index: number, result: CellResult) => void
  ): Promise<CellResult[]> {
    const results: CellResult[] = [];
    for (let i = 0; i < codes.length; i++) {
      if (this.cancelled) break;
      const cellResult: CellResult = {
        id: `cell-${i}`,
        code: codes[i],
        output: "",
        error: null,
        stderr: "",
        status: "running",
        executionTimeMs: 0,
        displayData: [],
      };
      onCellUpdate?.(i, cellResult);
      const run = await this.runCell(codes[i]);
      const final: CellResult = { ...cellResult, ...run };
      results.push(final);
      onCellUpdate?.(i, final);
    }
    return results;
  }

  get isReady(): boolean {
    return this.pyodide !== null;
  }
}

export const pyodideManager = new PyodideManager();
