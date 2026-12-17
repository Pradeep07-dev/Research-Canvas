import type { Connection, Edge } from "@xyflow/react";

import type { NodeType, ResearchFlowNode } from "@/src/store/canvasStore";

export type ResearchRelationship =
  | "related"
  | "supports"
  | "contradicts"
  | "investigates"
  | "references"
  | "groups";

export const relationshipLabels: Record<ResearchRelationship, string> = {
  related: "Related to",
  supports: "Supports",
  contradicts: "Contradicts",
  investigates: "Investigates",
  references: "References",
  groups: "Groups",
};

export function getDefaultRelationship(
  source: ResearchFlowNode,
  target: ResearchFlowNode
): ResearchRelationship {
  const sourceType: NodeType = source.data.type;
  const targetType: NodeType = target.data.type;

  if (sourceType === "cluster") {
    return "groups";
  }

  if (sourceType === "question") {
    return "investigates";
  }

  if (sourceType === "note" && targetType === "paper") {
    return "references";
  }

  if (
    sourceType === "insight" &&
    targetType === "paper" &&
    source.data.insight?.type === "contradiction"
  ) {
    return "contradicts";
  }

  return "related";
}

export function validateConnection(
  connection: Connection | Edge,
  nodes: ResearchFlowNode[],
  edges: Edge[]
): boolean {
  const { source, target } = connection;

  if (!source || !target) return false;

  if (source === target) return false;

  const sourceExists = nodes.some((node) => node.id === source);

  const targetExists = nodes.some((node) => node.id === target);

  if (!sourceExists || !targetExists) {
    return false;
  }

  const connectionExists = edges.some(
    (edge) =>
      (edge.source === source && edge.target === target) ||
      (edge.source === target && edge.target === source)
  );

  return !connectionExists;
}
