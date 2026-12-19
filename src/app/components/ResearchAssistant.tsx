"use client";

import { useEffect, useRef, useState } from "react";

import {
  Sparkles,
  X,
  ArrowUp,
  Square,
  MessageSquarePlus,
  AlertCircle,
  Paperclip,
  Network,
} from "lucide-react";

import {
  useResearchChatStore,
  type ResearchMessage,
} from "@/src/store/researchChatStore";

import { useCanvasStore } from "@/src/store/canvasStore";
import { streamResearchChat } from "@/src/lib/ai/streamResearchChat";
import { createStreamTextBuffer } from "@/src/lib/ai/streamTextBuffer";
import { buildResearchContext } from "@/src/lib/ai/researchContext";
import { getNodeTitle } from "@/src/lib/researchNodes";

import ConfirmDialog from "@/src/components/ui/ConfirmDialog";
import ResearchContextPicker from "./ResearchContextPicker";
import ConnectedContextToggle from "./ConnectedContextToggle";
import AssistantMessage from "./AssistantMessage";

interface ResearchAssistantProps {
  workspaceId: string;
  workspaceTitle: string;
  onClose: () => void;
}

const EMPTY_MESSAGES: ResearchMessage[] = [];

const suggestions = [
  "Summarize my selected research",
  "Identify potential research gaps",
  "Explain the key concepts",
];

export default function ResearchAssistant({
  workspaceId,
  workspaceTitle,
  onClose,
}: ResearchAssistantProps) {
  const messages = useResearchChatStore(
    (state) => state.conversations[workspaceId] ?? EMPTY_MESSAGES
  );

  const addMessage = useResearchChatStore((state) => state.addMessage);

  const appendMessageContent = useResearchChatStore(
    (state) => state.appendMessageContent
  );

  const clearConversation = useResearchChatStore(
    (state) => state.clearConversation
  );

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showClearDialog, setShowClearDialog] = useState(false);

  const [selectedContextIds, setSelectedContextIds] = useState<string[]>([]);

  const [includeConnected, setIncludeConnected] = useState(false);

  const workspaceNodeCount = useCanvasStore(
    (state) =>
      state.canvases.find((canvas) => canvas.id === workspaceId)?.nodes
        .length ?? 0
  );

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const container = scrollRef.current;

    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isStreaming]);

  const sendMessage = async (value: string) => {
    const content = value.trim();

    if (!content || abortRef.current) return;

    const canvas = useCanvasStore
      .getState()
      .canvases.find((canvas) => canvas.id === workspaceId);

    const nodes = canvas?.nodes ?? [];
    const hasManualContext = selectedContextIds.length > 0;

    const contextNodeIds = hasManualContext
      ? selectedContextIds
      : nodes.map((node) => node.id);

    const { context, selectedNodes, connectedNodes } = buildResearchContext({
      nodes,
      edges: canvas?.edges ?? [],
      selectedNodeIds: contextNodeIds,
      includeConnected: hasManualContext && includeConnected,
    });

    const controller = new AbortController();

    abortRef.current = controller;

    const userMessage: ResearchMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      createdAt: new Date().toISOString(),
      contextTitles: selectedNodes.map(getNodeTitle),
      connectedContextTitles: connectedNodes.map(getNodeTitle),
    };

    const assistantMessage: ResearchMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
    };

    const previousMessages =
      useResearchChatStore.getState().conversations[workspaceId] ?? [];

    const textBuffer = createStreamTextBuffer({
      interval: 25,
      charactersPerTick: 3,

      onChunk: (chunk) => {
        if (controller.signal.aborted) return;

        appendMessageContent(workspaceId, assistantMessage.id, chunk);
      },
    });

    const handleAbort = () => {
      textBuffer.stop();
    };

    controller.signal.addEventListener("abort", handleAbort, { once: true });

    addMessage(workspaceId, userMessage);
    addMessage(workspaceId, assistantMessage);

    setInput("");
    setSelectedContextIds([]);
    setIncludeConnected(false);
    setError(null);
    setIsStreaming(true);

    try {
      await streamResearchChat({
        messages: [...previousMessages, userMessage],
        context,
        signal: controller.signal,

        onChunk: (chunk) => {
          if (controller.signal.aborted) return;

          textBuffer.push(chunk);
        },
      });

      await textBuffer.drain();
    } catch (error) {
      if (!controller.signal.aborted) {
        await textBuffer.drain();

        if (!controller.signal.aborted) {
          console.error("Research assistant error:", error);

          setError("Unable to complete the response. Please try again.");
        }
      }
    } finally {
      textBuffer.stop();

      controller.signal.removeEventListener("abort", handleAbort);

      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsStreaming(false);
      }
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const resetComposer = () => {
    setInput("");
    setError(null);
    setSelectedContextIds([]);
    setIncludeConnected(false);
  };

  const handleNewConversation = () => {
    if (abortRef.current) return;

    if (messages.length > 0) {
      setShowClearDialog(true);
      return;
    }

    resetComposer();
    inputRef.current?.focus();
  };

  const handleContextChange = (ids: string[]) => {
    setSelectedContextIds(ids);

    if (!ids.length) {
      setIncludeConnected(false);
    }
  };

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-card">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Sparkles size={18} />
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-[13px] font-semibold text-foreground">
              Research Assistant
            </h2>

            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {workspaceTitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            title="New conversation"
            aria-label="New conversation"
            disabled={isStreaming}
            onClick={handleNewConversation}
            className="flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
          >
            <MessageSquarePlus size={17} />
          </button>

          <button
            type="button"
            title="Close assistant"
            aria-label="Close assistant"
            onClick={onClose}
            className="flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>
      </header>

      <div
        ref={scrollRef}
        className="min-h-0 min-w-0 w-full flex-1 overflow-x-hidden overflow-y-auto overscroll-contain scrollbar-thin px-4 py-5"
      >
        {messages.length === 0 ? (
          <div className="flex min-h-full flex-col justify-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Sparkles size={24} />
            </div>

            <h3 className="text-base font-semibold tracking-tight text-foreground">
              Explore your research
            </h3>

            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              Attach research nodes and their connections to explore your
              papers, notes and insights.
            </p>

            <div className="mt-6 space-y-2">
              <p className="mb-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Try asking
              </p>

              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setInput(suggestion);
                    inputRef.current?.focus();
                  }}
                  className="w-full cursor-pointer rounded-lg border border-border px-3 py-3 text-left text-xs leading-relaxed text-foreground transition-colors hover:border-primary/30 hover:bg-primary/5"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {messages.map((message, index) => {
              const isLastMessage = index === messages.length - 1;

              if (message.role === "user") {
                const hasContext = Boolean(
                  message.contextTitles?.length ||
                    message.connectedContextTitles?.length
                );

                return (
                  <div key={message.id} className="flex justify-end">
                    <div className="min-w-0 max-w-[90%] rounded-2xl rounded-br-md bg-primary/10 px-3.5 py-3">
                      {hasContext && (
                        <div className="mb-2 space-y-1 border-b border-primary/10 pb-2">
                          {message.contextTitles?.map((title, index) => (
                            <div
                              key={`${title}-${index}`}
                              className="flex items-center gap-1.5 text-[10px] text-primary"
                            >
                              <Paperclip size={11} className="shrink-0" />

                              <span className="truncate">{title}</span>
                            </div>
                          ))}

                          {Boolean(message.connectedContextTitles?.length) && (
                            <details className="text-[10px] text-primary">
                              <summary className="cursor-pointer">
                                <span className="inline-flex items-center gap-1.5">
                                  <Network size={11} className="shrink-0" />
                                  {message.connectedContextTitles?.length}{" "}
                                  connected nodes
                                </span>
                              </summary>

                              <div className="mt-1.5 space-y-1 pl-3">
                                {message.connectedContextTitles?.map(
                                  (title, index) => (
                                    <p
                                      key={`${title}-${index}`}
                                      className="truncate"
                                    >
                                      {title}
                                    </p>
                                  )
                                )}
                              </div>
                            </details>
                          )}
                        </div>
                      )}

                      <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-foreground">
                        {message.content}
                      </p>
                    </div>
                  </div>
                );
              }

              if (!message.content && !(isStreaming && isLastMessage)) {
                return null;
              }

              return (
                <AssistantMessage
                  key={message.id}
                  content={message.content}
                  isStreaming={isStreaming && isLastMessage}
                />
              );
            })}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-600"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />

            {error}
          </div>
        )}
      </div>

      <footer className="shrink-0 border-t border-border p-3">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void sendMessage(input);
          }}
          className="rounded-xl border border-border bg-background p-2.5 transition-colors focus-within:border-primary/40"
        >
          {selectedContextIds.length === 0 && workspaceNodeCount > 0 && (
            <div className="mb-2 inline-flex max-w-full items-center gap-1.5 rounded-md border border-primary/15 bg-primary/5 px-2 py-1.5 text-[11px] text-primary">
              <Network size={12} className="shrink-0" />

              <span>Current workspace context</span>
            </div>
          )}
          <ResearchContextPicker
            workspaceId={workspaceId}
            selectedIds={selectedContextIds}
            onChange={handleContextChange}
            disabled={isStreaming}
          />

          <ConnectedContextToggle
            workspaceId={workspaceId}
            selectedIds={selectedContextIds}
            enabled={includeConnected}
            onChange={setIncludeConnected}
            disabled={isStreaming}
          />

          <textarea
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask a research question..."
            aria-label="Research question"
            rows={3}
            maxLength={8000}
            className="mt-1.5 w-full resize-none bg-transparent px-1 py-1 text-[13px] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();

                if (!isStreaming) {
                  void sendMessage(input);
                }
              }
            }}
          />

          <div className="flex items-center justify-between gap-2">
            <span className="px-1 text-[10px] text-muted-foreground">
              Research assistant
            </span>

            {isStreaming ? (
              <button
                type="button"
                title="Stop response"
                aria-label="Stop response"
                onClick={handleStop}
                className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-primary text-primary-foreground hover:opacity-90"
              >
                <Square size={13} fill="currentColor" />
              </button>
            ) : (
              <button
                type="submit"
                title="Send message"
                aria-label="Send message"
                disabled={!input.trim()}
                className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-primary text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowUp size={18} />
              </button>
            )}
          </div>
        </form>

        <p className="mt-2 text-center text-[10px] text-muted-foreground">
          AI can make mistakes. Verify research findings.
        </p>
      </footer>

      <ConfirmDialog
        open={showClearDialog}
        title="Start a new conversation?"
        description="Your current conversation will be cleared. This action cannot be undone."
        confirmLabel="New conversation"
        onClose={() => setShowClearDialog(false)}
        onConfirm={() => {
          clearConversation(workspaceId);
          resetComposer();
        }}
      />
    </section>
  );
}
