"use client";

import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState } from "react";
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
import { ArrowUp, Square, X } from "lucide-react";

export default function ChatInterface() {
  const { messages, sendMessage, status, stop } = useChat();

  const [input, setInput] = useState("");
  const isLoading = status === "streaming" || status === "submitted";

  const handleSubmit = async () => {
    const text = input.trim();

    if (!text) return;

    await sendMessage({
      text,
    });

    setInput("");
  };

  return (
    <div className="flex max-h-full h-full w-full flex-col bg-background relative px-1">
      <ChatContainerRoot className="flex-1 max-w-6xl w-full mx-auto px-3">
        <ChatContainerContent className="space-y-8 py-4 pb-40">
          {messages.map((message) => {
            const isAssistant = message.role === "assistant";

            const textContent = message.parts
              .filter(
                (part): part is { type: "text"; text: string } =>
                  part.type === "text",
              )
              .map((part) => part.text)
              .join("\n");

            return (
              <Message
                key={message.id}
                className={
                  message.role === "user" ? "justify-end" : "justify-start"
                }
              >
                <div className="max-w-full flex-1">
                  {isAssistant ? (
                    <div className="text-foreground prose dark:prose-invert rounded-lg max-w-none">
                      <Markdown>{textContent}</Markdown>
                    </div>
                  ) : (
                    <MessageContent className="bg-secondary text-primary max-w-3xl ml-auto p-3 px-5">
                      {textContent}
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
