"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  Paperclip,
  Search,
  X,
  Check,
  Plus,
  FileText,
  Lightbulb,
  HelpCircle,
  StickyNote,
  Layers,
} from "lucide-react";

import { useCanvasStore } from "@/src/store/canvasStore";

import { getNodeTitle, getNodeSearchText } from "@/src/lib/researchNodes";

import { getNodeColors } from "@/src/lib/nodeColors";

import { MAX_CONTEXT_NODES } from "@/src/lib/ai/researchContext";

interface ResearchContextPickerProps {
  workspaceId: string;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}

const nodeIcons = {
  paper: FileText,
  insight: Lightbulb,
  question: HelpCircle,
  note: StickyNote,
  cluster: Layers,
};

export default function ResearchContextPicker({
  workspaceId,
  selectedIds,
  onChange,
  disabled = false,
}: ResearchContextPickerProps) {
  const canvas = useCanvasStore((state) =>
    state.canvases.find((canvas) => canvas.id === workspaceId)
  );

  const selectedNodeId = useCanvasStore((state) => state.selectedNodeId);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const nodes = canvas?.nodes ?? [];

  const selectedNodes = nodes.filter((node) => selectedIds.includes(node.id));

  const currentNode = nodes.find((node) => node.id === selectedNodeId);

  const reachedLimit = selectedNodes.length >= MAX_CONTEXT_NODES;

  const filteredNodes = useMemo(() => {
    const search = query.trim().toLowerCase();

    return nodes.filter((node) => getNodeSearchText(node).includes(search));
  }, [nodes, query]);

  useEffect(() => {
    if (!open) return;

    searchRef.current?.focus();

    const handleOutsideClick = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);

      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const toggleNode = (id: string) => {
    if (disabled) return;

    const validIds = selectedNodes.map((node) => node.id);

    if (validIds.includes(id)) {
      onChange(validIds.filter((item) => item !== id));
      return;
    }

    if (reachedLimit) return;

    onChange([...validIds, id]);
  };

  return (
    <div ref={containerRef} className="relative">
      {selectedNodes.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {selectedNodes.map((node) => {
            const colors = getNodeColors(node.data);
            const Icon = nodeIcons[node.data.type];

            return (
              <div
                key={node.id}
                style={{
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.accent,
                }}
                className="flex max-w-full items-center gap-1.5 rounded-md border px-2 py-1.5"
              >
                <Icon size={12} className="shrink-0" />

                <span className="max-w-[180px] truncate text-[11px] font-medium">
                  {getNodeTitle(node)}
                </span>

                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Remove ${getNodeTitle(node)} from context`}
                  onClick={() => toggleNode(node.id)}
                  className="flex shrink-0 cursor-pointer items-center justify-center rounded-sm hover:bg-black/5 disabled:opacity-40"
                >
                  <X size={12} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={disabled}
          aria-expanded={open}
          onClick={() => {
            setOpen((previous) => !previous);
            setQuery("");
          }}
          className="flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-primary disabled:opacity-40"
        >
          <Paperclip size={14} />
          Add context
          {selectedNodes.length > 0 && (
            <span className="rounded bg-primary/10 px-1.5 py-0.5 text-primary">
              {selectedNodes.length}
            </span>
          )}
        </button>

        {currentNode &&
          !selectedIds.includes(currentNode.id) &&
          !reachedLimit && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => toggleNode(currentNode.id)}
              className="flex min-w-0 cursor-pointer items-center gap-1 rounded-md bg-primary/5 px-2 py-1.5 text-[11px] text-primary hover:bg-primary/10 disabled:opacity-40"
            >
              <Plus size={12} />
              Attach selected node
            </button>
          )}
      </div>

      {open && (
        <div className="absolute inset-x-0 bottom-full z-50 mb-2 overflow-hidden rounded-xl border border-border bg-card shadow-xl">
          <div className="border-b border-border p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold">Research context</span>

              <span className="text-[10px] text-muted-foreground">
                {selectedNodes.length}/{MAX_CONTEXT_NODES}
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-2">
              <Search size={14} className="shrink-0 text-muted-foreground" />

              <input
                ref={searchRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search research nodes..."
                aria-label="Search research nodes"
                className="w-full min-w-0 bg-transparent text-xs outline-none"
              />
            </div>
          </div>

          <div className="max-h-[240px] overflow-y-auto overscroll-contain p-1.5">
            {filteredNodes.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                {nodes.length === 0
                  ? "Add research nodes to your canvas first."
                  : "No matching research nodes."}
              </div>
            ) : (
              filteredNodes.map((node) => {
                const selected = selectedIds.includes(node.id);

                const colors = getNodeColors(node.data);
                const Icon = nodeIcons[node.data.type];

                return (
                  <button
                    key={node.id}
                    type="button"
                    aria-pressed={selected}
                    disabled={disabled || (!selected && reachedLimit)}
                    onClick={() => toggleNode(node.id)}
                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      selected ? "bg-primary/5" : "hover:bg-muted"
                    }`}
                  >
                    <div
                      style={{
                        backgroundColor: colors.background,
                        color: colors.accent,
                      }}
                      className="flex size-8 shrink-0 items-center justify-center rounded-lg"
                    >
                      <Icon size={15} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-foreground">
                        {getNodeTitle(node)}
                      </p>

                      <p className="mt-0.5 text-[10px] capitalize text-muted-foreground">
                        {node.data.type}
                      </p>
                    </div>

                    <div
                      className={`flex size-4 shrink-0 items-center justify-center rounded border ${
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border"
                      }`}
                    >
                      {selected && <Check size={11} />}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border px-3 py-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange([])}
              className="cursor-pointer text-[11px] text-muted-foreground hover:text-foreground disabled:opacity-40"
            >
              Clear all
            </button>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="cursor-pointer rounded-md bg-primary px-3 py-1.5 text-[11px] font-medium text-primary-foreground"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
