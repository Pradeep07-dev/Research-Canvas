"use client";

import { useMemo, useState } from "react";
import { Network, ChevronDown } from "lucide-react";

import { useCanvasStore } from "@/src/store/canvasStore";
import { getConnectedNodes } from "@/src/lib/ai/connectedContext";
import { getNodeTitle } from "@/src/lib/researchNodes";
import { getNodeColors } from "@/src/lib/nodeColors";

interface ConnectedContextToggleProps {
  workspaceId: string;
  selectedIds: string[];
  enabled: boolean;
  onChange: (enabled: boolean) => void;
  disabled?: boolean;
}

export default function ConnectedContextToggle({
  workspaceId,
  selectedIds,
  enabled,
  onChange,
  disabled = false,
}: ConnectedContextToggleProps) {
  const canvas = useCanvasStore((state) =>
    state.canvases.find((canvas) => canvas.id === workspaceId)
  );

  const [expanded, setExpanded] = useState(false);

  const connectedNodes = useMemo(() => {
    if (!canvas || !selectedIds.length) return [];

    return getConnectedNodes({
      nodes: canvas.nodes,
      edges: canvas.edges,
      selectedNodeIds: selectedIds,
    });
  }, [canvas, selectedIds]);

  if (!selectedIds.length || !connectedNodes.length) {
    return null;
  }

  return (
    <div className="mt-2 rounded-lg border border-border bg-card">
      <div className="flex items-center gap-2.5 px-2.5 py-2">
        <Network size={15} className="shrink-0 text-primary" />

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium text-foreground">
            Include connected research
          </p>

          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((previous) => !previous)}
            className="mt-0.5 flex cursor-pointer items-center gap-1 text-[10px] text-muted-foreground hover:text-primary"
          >
            {connectedNodes.length} related{" "}
            {connectedNodes.length === 1 ? "node" : "nodes"}
            <ChevronDown
              size={11}
              className={`transition-transform ${expanded ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        <button
          type="button"
          role="switch"
          aria-label="Include connected research"
          aria-checked={enabled}
          disabled={disabled}
          onClick={() => onChange(!enabled)}
          className={`relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
            enabled ? "bg-primary" : "bg-border"
          }`}
        >
          <span
            className={`absolute left-0.5 top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform ${
              enabled ? "translate-x-4" : ""
            }`}
          />
        </button>
      </div>

      {expanded && (
        <div className="max-h-32 space-y-1.5 overflow-y-auto border-t border-border px-3 py-2.5">
          {connectedNodes.map((node) => {
            const colors = getNodeColors(node.data);

            return (
              <div key={node.id} className="flex min-w-0 items-center gap-2">
                <span
                  style={{
                    backgroundColor: colors.accent,
                  }}
                  className="size-2 shrink-0 rounded-full"
                />

                <span className="min-w-0 flex-1 truncate text-[11px] text-foreground">
                  {getNodeTitle(node)}
                </span>

                <span className="shrink-0 text-[10px] capitalize text-muted-foreground">
                  {node.data.type}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
