"use client";

import { useState, useEffect, useRef } from "react";
import { Copy, Check, Sparkles, Loader2, Lightbulb } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import toast from "react-hot-toast";

import { useCanvasStore } from "@/src/store/canvasStore";

interface AssistantMessageProps {
  content: string;
  isStreaming: boolean;
}

export default function AssistantMessage({
  content,
  isStreaming,
}: AssistantMessageProps) {
  const [copied, setCopied] = useState(false);

  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const addNode = useCanvasStore((state) => state.addNode);

  useEffect(() => {
    return () => {
      if (copyTimer.current) {
        clearTimeout(copyTimer.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);

      setCopied(true);

      if (copyTimer.current) {
        clearTimeout(copyTimer.current);
      }

      copyTimer.current = setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      toast.error("Unable to copy response");
    }
  };

  const handleSaveInsight = () => {
    const { nodes, activeCanvasId } = useCanvasStore.getState();

    if (!activeCanvasId || !content.trim()) {
      return;
    }

    const id = crypto.randomUUID();

    const rightmostPosition = nodes.length
      ? Math.max(...nodes.map((node) => node.position.x)) + 320
      : 100;

    addNode({
      id,
      type: "researchNode",
      position: {
        x: rightmostPosition,
        y: 100,
      },
      data: {
        type: "insight",
        insight: {
          id,
          content,
          type: "synthesis",
          sourceIds: [],
          confidence: 0,
        },
      },
    });

    toast.success("Insight added to canvas");
  };

  return (
    <div className="w-full min-w-0 max-w-full">
      <div className="mb-2 flex items-center gap-2">
        <Sparkles size={15} className="text-primary" />

        <span className="text-xs font-semibold text-foreground">Assistant</span>
      </div>

      {content ? (
        <>
          <div className="research-markdown w-full min-w-0 max-w-full text-[13px] leading-[1.8] text-foreground">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              skipHtml
              components={{
                a: ({ node, ...props }) => (
                  <a {...props} target="_blank" rel="noopener noreferrer" />
                ),
                img: ({ alt }) => <span>{alt || "[Image omitted]"}</span>,
              }}
            >
              {content}
            </ReactMarkdown>

            {isStreaming && (
              <span className="inline-block h-3.5 w-1.5 animate-pulse rounded-sm bg-primary align-middle" />
            )}
          </div>

          {!isStreaming && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy()}
                title={copied ? "Copied" : "Copy response"}
                aria-label={copied ? "Response copied" : "Copy response"}
                className="flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {copied ? (
                  <Check size={14} className="text-green-600" />
                ) : (
                  <Copy size={14} />
                )}
              </button>

              <button
                type="button"
                onClick={handleSaveInsight}
                className="flex cursor-pointer items-center gap-1.5 rounded-md border border-border px-2 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:bg-primary/5 hover:text-primary"
              >
                <Lightbulb size={13} />
                Save as insight
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
          <Loader2 size={14} className="animate-spin" />
          Thinking...
        </div>
      )}
    </div>
  );
}
