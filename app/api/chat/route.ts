import { type UIMessage, ToolLoopAgent, createAgentUIStreamResponse } from "ai";
import { createWorkersAI } from "workers-ai-provider";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { currentLocationTool, weatherTool } from "./tools";

const SYSTEM_PROMPT = `
When generating Python notebook-style code that uses the \`marimo\` library,
always wrap it in a \`\`\`marimo code fence (not \`\`\`python).
This triggers a live embedded notebook renderer in the UI.

A valid marimo notebook looks like:

\`\`\`marimo
import marimo as mo
app = mo.App()

@app.cell
def __():
  import marimo as mo
  return (mo,)

@app.cell
def __(mo):
  mo.md("## Hello!")
  return
\`\`\`

Keep notebooks concise — the compressed code must be under 14kb.
You may generate multiple INDEPENDENT notebooks if requried.
Avoid large inline datasets; generate them programmatically instead.

Available packages with versions:
Markdown - 3.10.2
micropip - 0.11.1
msgspec - 0.20.0
packaging - 26.1
PyYAML - 6.0.3
narwhals - 2.19.0
pymdown-extensions - 10.21.3
marimo-base - 0.23.14
six - 1.17.0
cycler - 0.12.1
parso - 0.8.6
kiwisolver - 1.5.0
pyparsing - 3.3.2
python-dateutil - 2.9.0.post0
docutils - 0.22.4
pytz - 2026.1.post1
pillow - 12.2.0
jedi - 0.19.2
pyodide-http - 0.2.2
fonttools - 4.62.1
Pygments - 2.20.0
numpy - 2.4.3
contourpy - 1.3.3
matplotlib - 3.10.8
marimo - 0.23.14
import micropip and use micropip.install("plotly") to install packages
`;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const { env } = getCloudflareContext();
  const workersai = createWorkersAI({
    binding: env.AI,
    // accountId: process.env.CLOUDFLARE_ACCOUNT_ID as string,
    // apiKey: process.env.CLOUDFLARE_AI_API_KEY as string,
  });

  const model = workersai("@cf/zai-org/glm-4.7-flash", {
    // const model = workersai("@cf/moonshotai/kimi-k2.7-code", {
    safePrompt: true,
  });

  const agent = new ToolLoopAgent({
    model,
    instructions: SYSTEM_PROMPT,
    tools: {
      Weather: weatherTool,
      "Current Location": currentLocationTool,
    },
  });

  return createAgentUIStreamResponse({
    agent,
    uiMessages: messages,
  });
}
