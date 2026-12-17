import type { Edge } from "@xyflow/react";
import type { ResearchFlowNode } from "@/src/store/canvasStore";
import { getNodeColors } from "./nodeColors";

export function normalizeEdges(
  edges: Edge[],
  nodes: ResearchFlowNode[]
): Edge[] {
  return edges.map((edge) => {
    const sourceNode = nodes.find((node) => node.id === edge.source);

    if (!sourceNode) return edge;

    const colors = getNodeColors(sourceNode.data);

    return {
      ...edge,
      sourceHandle: edge.sourceHandle ?? "right",
      targetHandle: edge.targetHandle ?? "left",
      interactionWidth: 20,
      style: {
        ...edge.style,
        stroke: colors.edge,
        strokeWidth: 1.8,
      },
      markerEnd: undefined,
    };
  });
}
