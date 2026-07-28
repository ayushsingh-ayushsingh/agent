"use client";

import { useChat } from "@ai-sdk/react";
import { useState } from "react";
import {
  ChatContainerContent,
  ChatContainerRoot,
} from "@/components/ui/chat-container";
import { ScrollButton } from "@/components/ui/scroll-button";
import { Markdown } from "@/components/ui/markdown";
import { Message, MessageContent } from "@/components/ui/message";
import { Button } from "@/components/ui/button";
import {
  PromptInput,
  PromptInputAction,
  PromptInputActions,
  PromptInputTextarea,
} from "@/components/ui/prompt-input";
import { ArrowUp, Square, Brain } from "lucide-react";

// ⚠️ Adjust these import paths to match your actual prompt-kit installation directory
// (e.g., "@/components/ui/chain-of-thought" or "@/components/prompt-kit/chain-of-thought")
import {
  ChainOfThought,
  ChainOfThoughtStep,
  ChainOfThoughtTrigger,
  ChainOfThoughtContent,
} from "@/components/ui/chain-of-thought";
import { Tool } from "@/components/ui/tool";

export default function ChatInterface() {
  const { messages, sendMessage, status, stop } = useChat();

  const [input, setInput] = useState("");
  const isLoading = status === "streaming" || status === "submitted";

  const handleSubmit = async () => {
    const text = input.trim();
    if (!text) return;

    await sendMessage({ text });
    setInput("");
  };

  return (
    <div className="flex max-h-full h-full w-full flex-col bg-background relative px-1">
      <ChatContainerRoot className="flex-1 max-w-6xl w-full mx-auto px-3">
        <ChatContainerContent className="space-y-8 py-4 pb-40">
          {messages.map((message) => {
            const isAssistant = message.role === "assistant";

            return (
              <Message
                key={message.id}
                className={
                  message.role === "user" ? "justify-end" : "justify-start"
                }
              >
                <div className="max-w-full flex-1 space-y-4">
                  {isAssistant ? (
                    <div className="text-foreground prose dark:prose-invert rounded-lg max-w-none space-y-4">
                      {message.parts?.map((part, index) => {
                        switch (part.type) {
                          case "text":
                            return (
                              <Markdown key={`${message.id}-text-${index}`}>
                                {part.text}
                              </Markdown>
                            );

                          case "reasoning":
                            return (
                              <ChainOfThought
                                key={`${message.id}-reasoning-${index}`}
                              >
                                <ChainOfThoughtStep>
                                  <ChainOfThoughtTrigger
                                    leftIcon={<Brain className="size-4" />}
                                  >
                                    Reasoning
                                  </ChainOfThoughtTrigger>
                                  <ChainOfThoughtContent>
                                    <div className="text-sm text-muted-foreground">
                                      <Markdown>{part.text}</Markdown>
                                    </div>
                                  </ChainOfThoughtContent>
                                </ChainOfThoughtStep>
                              </ChainOfThought>
                            );

                          case "step-start":
                            return (
                              <div
                                key={`${message.id}-step-${index}`}
                                className="my-4"
                              />
                            );

                          default:
                            // Handle tool calls (e.g., "tool-weather" or "dynamic-tool")
                            if (
                              part.type.startsWith("tool-") ||
                              part.type === "dynamic-tool"
                            ) {
                              // Explicitly cast to `any` to bypass TypeScript's union narrowing limitations.
                              // We know it's a tool part because we verified the `type` string above.
                              const toolPart = part as any;

                              const toolName = toolPart.type.startsWith("tool-")
                                ? toolPart.type.slice(5)
                                : toolPart.toolName || "tool";

                              let toolState = toolPart.state;

                              // Map AI SDK v5/v6 approval states to prompt-kit's expected states
                              if (
                                toolState === "approval-requested" ||
                                toolState === "approval-responded" ||
                                toolState === "output-denied"
                              ) {
                                toolState = "input-available";
                              }

                              // Construct the object matching prompt-kit's `ToolPart` interface
                              const uiToolPart = {
                                type: toolName,
                                state: toolState as
                                  | "input-streaming"
                                  | "input-available"
                                  | "output-available"
                                  | "output-error",
                                input: toolPart.input,
                                output: toolPart.output,
                                toolCallId: toolPart.toolCallId,
                                errorText: toolPart.errorText,
                              };

                              return (
                                <Tool
                                  key={`${message.id}-tool-${index}`}
                                  toolPart={uiToolPart}
                                />
                              );
                            }

                            // Fallback for any other unknown part types (sources, files, custom data, etc.)
                            // This ensures "everything" is shown as requested, without breaking the build.
                            return (
                              <div
                                key={`${message.id}-unknown-${index}`}
                                className="rounded-md border border-border bg-muted p-3 text-xs font-mono text-muted-foreground"
                              >
                                <div className="mb-1 font-semibold">
                                  Unknown Part Type: {part.type}
                                </div>
                                <pre className="overflow-x-auto">
                                  {JSON.stringify(part, null, 2)}
                                </pre>
                              </div>
                            );
                        }
                      })}
                    </div>
                  ) : (
                    <MessageContent className="bg-secondary text-primary max-w-3xl ml-auto p-3 px-5">
                      {message.parts
                        ?.filter(
                          (part): part is { type: "text"; text: string } =>
                            part.type === "text",
                        )
                        .map((part) => part.text)
                        .join("\n")}
                    </MessageContent>
                  )}
                </div>
              </Message>
            );
          })}
        </ChatContainerContent>
      </ChatContainerRoot>

      <div className="w-full sticky bg-background bottom-0">
        <div className="mx-auto max-w-6xl">
          <PromptInput
            onSubmit={handleSubmit}
            className="w-full rounded-2xl border bg-background shadow-sm pb-0 rounded-b-none"
          >
            <PromptInputTextarea
              placeholder="Ask me anything..."
              value={isLoading ? "" : input}
              disabled={isLoading}
              onChange={(e) => setInput(e.target.value)}
            />

            <PromptInputActions className="flex items-center justify-between gap-2 py-2">
              <div />
              <PromptInputAction
                tooltip={isLoading ? "Stop generation" : "Send message"}
              >
                <Button
                  type={isLoading ? "button" : "submit"}
                  variant="default"
                  size="icon"
                  className="h-9 w-9 rounded-full shadow-sm"
                  onClick={isLoading ? stop : handleSubmit}
                  disabled={!input.trim() && !isLoading}
                >
                  {isLoading ? (
                    <Square className="size-4 fill-current" />
                  ) : (
                    <ArrowUp className="size-4" />
                  )}
                </Button>
              </PromptInputAction>
            </PromptInputActions>
          </PromptInput>
        </div>
      </div>
    </div>
  );
}
