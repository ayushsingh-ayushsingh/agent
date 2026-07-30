"use client";

import { PyodideNotebook } from "@/components/pyodide-notebook";

export default function NotebookPage() {
  const demoCode = [
    `# Cell 1: Python version info
import sys
print(f"Python {sys.version}")
print(f"Platform: {sys.platform}")`,

    `# Cell 2: NumPy array display (return value captured)
import numpy as np
arr = np.array([[1, 2, 3], [4, 5, 6], [7, 8, 9]])
arr`,

    `# Cell 3: Pandas DataFrame (rendered as HTML table)
import pandas as pd
df = pd.DataFrame({
    "City": ["London", "Tokyo", "New York", "Paris", "Sydney"],
    "Population (M)": [9.5, 14.0, 8.4, 11.0, 5.3],
    "Country": ["UK", "Japan", "USA", "France", "Australia"]
})
df`,

    `# Cell 4: Matplotlib plot (auto-captured as PNG)
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

x = np.linspace(0, 10, 100)
fig, ax = plt.subplots(figsize=(8, 4))
ax.plot(x, np.sin(x), label="sin(x)", linewidth=2)
ax.plot(x, np.cos(x), label="cos(x)", linewidth=2)
ax.set_xlabel("x")
ax.set_ylabel("y")
ax.set_title("Trigonometric Functions")
ax.legend()
ax.grid(True, alpha=0.3)
plt.show()`,

    `# Cell 5: Multiple outputs in one cell
from IPython.display import display, Markdown, SVG

display(Markdown("# Rich Display"))
display(Markdown("This cell shows **multiple** display outputs."))
display(Markdown("Second paragraph."))

svg_data = '''<svg width="200" height="80" xmlns="http://www.w3.org/2000/svg">
  <rect x="10" y="10" width="180" height="60" rx="10" fill="#4f46e5" opacity="0.8"/>
  <text x="100" y="48" font-size="20" fill="white" text-anchor="middle" font-family="sans-serif">SVG Output</text>
</svg>'''
from IPython.display import SVG as SVGDisplay
display(SVGDisplay(svg_data))

print("All displays shown above!")`,

    `# Cell 6: Plotly interactive chart
import micropip
await micropip.install("plotly")
import plotly.express as px

df = px.data.iris()
fig = px.scatter(
    df, x="sepal_width", y="sepal_length",
    color="species", size="petal_length",
    title="Iris Dataset - Plotly Interactive",
    width=700, height=450
)
fig`,

    `# Cell 7: Audio sine wave generation
import numpy as np
import struct
import io
import base64

sample_rate = 44100
duration = 2.0
t = np.linspace(0, duration, int(sample_rate * duration), False)
tone = 0.3 * np.sin(2 * np.pi * 440 * t)
tone = np.clip(tone, -1, 1)
pcm = (tone * 32767).astype(np.int16)

buf = io.BytesIO()
n_samples = len(pcm)
data_size = n_samples * 2
buf.write(b'RIFF')
buf.write(struct.pack('<I', 36 + data_size))
buf.write(b'WAVE')
buf.write(b'fmt ')
buf.write(struct.pack('<I', 16))
buf.write(struct.pack('<H', 1))
buf.write(struct.pack('<H', 1))
buf.write(struct.pack('<I', sample_rate))
buf.write(struct.pack('<I', sample_rate * 2))
buf.write(struct.pack('<H', 2))
buf.write(struct.pack('<H', 16))
buf.write(b'data')
buf.write(struct.pack('<I', data_size))
buf.write(pcm.tobytes())
buf.seek(0)

from IPython.display import Audio, display
display(Audio(buf.read(), rate=sample_rate))
print("440Hz sine wave generated")`,

    `# Cell 8: Warnings handled separately from errors
import warnings
warnings.warn("This is a non-critical warning")
warnings.warn("Another warning for demonstration")

print("Cell completed with warnings above")`,

    `# Cell 9: Error display with traceback
print("This code will error:")
result = 1 / 0
print("This line never runs")`,
  ];

  return (
    <main className="min-h-[60vh] w-full bg-background p-6">
      <div className="w-full mx-auto space-y-6">
        {/* <div className="space-y-2 prose dark:prose-invert max-w-none">
          <h1 className="text-3xl font-bold tracking-tight">WASM Python Notebook</h1>
          <p className="text-muted-foreground">
            Full Jupyter-like experience in your browser. Rich outputs: HTML tables, images,
            interactive plots with Plotly, Markdown, SVG, video, and audio.
          </p>
        </div>*/}
        <PyodideNotebook codeCells={demoCode} autoRun={true} title="Demo Notebook" />
      </div>
    </main>
  );
}
