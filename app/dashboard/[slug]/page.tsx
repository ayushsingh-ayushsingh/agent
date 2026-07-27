"use client";

import { useChat } from "@ai-sdk/react";
import { useState, useRef } from "react";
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
import { ArrowUp, Paperclip, Square, X } from "lucide-react";

export default function ChatInterface() {
  const { messages, sendMessage, status, stop } = useChat();

  const [input, setInput] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const isLoading = status === "streaming" || status === "submitted";

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files) return;
    const newFiles = Array.from(event.target.files);
    setFiles((prev) => [...prev, ...newFiles]);
  };

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    if (uploadInputRef.current) {
      uploadInputRef.current.value = "";
    }
  };

  const handleSubmit = async () => {
    const text = input.trim();

    if (!text && files.length === 0) return;

    await sendMessage({
      text,
      files: files.length > 0 ? files : undefined,
    });

    setInput("");
    setFiles([]);

    if (uploadInputRef.current) {
      uploadInputRef.current.value = "";
    }
  };

  return (
    <div className="flex max-h-full h-full w-full flex-col bg-background relative px-1">
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          console.log("Clear chat");
        }}
        className="top-14 left-4 fixed"
      >
        Clear Chat
      </Button>

      <ChatContainerRoot className="flex-1 max-w-6xl w-full mx-auto">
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
                    <MessageContent className="bg-secondary text-primary max-w-3xl ml-auto p-3">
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
            {files.length > 0 && (
              <div className="flex flex-wrap gap-2 px-3 pt-3">
                {files.map((file, index) => (
                  <div
                    key={file.name + index}
                    className="flex items-center gap-2 rounded-lg border bg-muted px-3 py-1.5 text-sm"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Paperclip className="size-4 text-muted-foreground" />
                    <span className="max-w-36 truncate">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(index)}
                      className="rounded-full p-0.5 transition-colors hover:bg-background"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <PromptInputTextarea
              placeholder="Ask me anything..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />

            <PromptInputActions className="flex items-center justify-between gap-2 py-2">
              <PromptInputAction tooltip="Attach files">
                <label
                  htmlFor="file-upload"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-muted"
                >
                  <input
                    id="file-upload"
                    ref={uploadInputRef}
                    type="file"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <Paperclip className="size-4.5 text-muted-foreground" />
                </label>
              </PromptInputAction>

              <PromptInputAction
                tooltip={isLoading ? "Stop generation" : "Send message"}
              >
                <Button
                  type={isLoading ? "button" : "submit"}
                  variant="default"
                  size="icon"
                  className="h-9 w-9 rounded-full shadow-sm"
                  onClick={isLoading ? stop : undefined}
                  disabled={!input.trim() && files.length === 0 && !isLoading}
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
