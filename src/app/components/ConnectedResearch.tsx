"use client";

import { useMemo } from "react";

import {
  FileText,
  Lightbulb,
  HelpCircle,
  StickyNote,
  Layers,
  ArrowUpRight,
  Link2,
} from "lucide-react";

import { useCanvasStore } from "@/src/store/canvasStore";

import { getNodeColors } from "@/src/lib/nodeColors";

import { getNodeTitle } from "@/src/lib/researchNodes";

import {
  relationshipLabels,
  type ResearchRelationship,
} from "@/src/lib/researchRelationships";

interface ConnectedResearchProps {
  nodeId: string;
}

const typeIcons = {
  paper: FileText,
  insight: Lightbulb,
  question: HelpCircle,
  note: StickyNote,
  cluster: Layers,
};

const inverseLabels: Record<ResearchRelationship, string> = {
  related: "Related to",
  supports: "Supported by",
  contradicts: "Contradicted by",
  investigates: "Investigated by",
  references: "Referenced by",
  groups: "Grouped by",
};

export default function ConnectedResearch({ nodeId }: ConnectedResearchProps) {
  const nodes = useCanvasStore((state) => state.nodes);

  const edges = useCanvasStore((state) => state.edges);

  const selectNode = useCanvasStore((state) => state.selectNode);

  const connections = useMemo(() => {
    const nodesById = new Map(nodes.map((node) => [node.id, node]));

    return edges.flatMap((edge) => {
      if (edge.source !== nodeId && edge.target !== nodeId) {
        return [];
      }

      const isOutgoing = edge.source === nodeId;

      const connectedNodeId = isOutgoing ? edge.target : edge.source;

      const node = nodesById.get(connectedNodeId);

      if (!node) return [];

      const relationship = (edge.data?.relationship ??
        "related") as ResearchRelationship;

      const label = isOutgoing
        ? relationshipLabels[relationship]
        : inverseLabels[relationship];

      return [
        {
          edgeId: edge.id,
          node,
          label: label ?? "Related to",
        },
      ];
    });
  }, [nodeId, nodes, edges]);

  return (
    <section className="mt-5 border-t border-border pt-4">
      <div className="mb-3 flex items-center gap-2">
        <Link2 size={15} className="text-muted-foreground" />

        <h3 className="text-xs font-semibold text-foreground">
          Connected research
        </h3>

        <span className="ml-auto rounded-md bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
          {connections.length}
        </span>
      </div>

      {connections.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Connect this item to other research nodes to explore related
            findings.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {connections.map(({ edgeId, node, label }) => {
            const Icon = typeIcons[node.data.type] || FileText;

            const colors = getNodeColors(node.data);

            return (
              <button
                key={edgeId}
                type="button"
                onClick={() => selectNode(node.id)}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-card p-2.5 text-left transition-colors hover:bg-muted"
              >
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                  style={{
                    backgroundColor: colors.background,
                    color: colors.accent,
                  }}
                >
                  <Icon size={14} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-foreground">
                    {getNodeTitle(node)}
                  </p>

                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {label}
                  </p>
                </div>

                <ArrowUpRight
                  size={13}
                  className="shrink-0 text-muted-foreground"
                />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
