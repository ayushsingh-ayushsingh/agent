import { tool } from "ai";
import z from "zod";

export const weatherTool = tool({
  description: "Get the weather in a location (celcius)",
  inputSchema: z.object({
    location: z.string(),
  }),
  execute: async ({ location }) => ({
    location,
    temperature: Math.round(Math.random() * (90 - 32) + 32),
  }),
});

export const currentLocationTool = tool({
  description: "Get current location",
  inputSchema: z.object({}),
  execute: async ({}) => ({
    location: "Bhopal",
  }),
});
