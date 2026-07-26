import {
  streamText,
  type UIMessage,
  convertToModelMessages,
  tool,
  createUIMessageStreamResponse,
  toUIMessageStream,
} from "ai";
import { z } from "zod";
import { createWorkersAI } from "workers-ai-provider";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();
  console.log("Check the presence: ", !!getCloudflareContext().env.AI);

  const { env } = getCloudflareContext();
  const workersai = createWorkersAI({
    binding: env.AI,
    // accountId: process.env.CLOUDFLARE_ACCOUNT_ID as string,
    // apiKey: process.env.CLOUDFLARE_AI_API_KEY as string,
  });
  const model = workersai("@cf/zai-org/glm-4.7-flash", {
    safePrompt: true,
  });

  const result = streamText({
    model,
    messages: await convertToModelMessages(messages),
    tools: {
      weather: tool({
        description: "Get the weather in a location (fahrenheit)",
        inputSchema: z.object({
          location: z.string(),
        }),
        execute: async ({ location }) => ({
          location,
          temperature: Math.round(Math.random() * (90 - 32) + 32),
        }),
      }),
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
