import type { Edge } from "@xyflow/react";

import type { ResearchFlowNode } from "@/src/store/canvasStore";

import { getNodeColors } from "./nodeColors";

import { getDefaultRelationship } from "./researchRelationships";

export function normalizeEdges(
  edges: Edge[],
  nodes: ResearchFlowNode[]
): Edge[] {
  const nodesById = new Map(nodes.map((node) => [node.id, node]));

  return edges.map((edge) => {
    const sourceNode = nodesById.get(edge.source);
    const targetNode = nodesById.get(edge.target);

    if (!sourceNode || !targetNode) {
      return edge;
    }

    const colors = getNodeColors(sourceNode.data);

    return {
      ...edge,

      sourceHandle: edge.sourceHandle ?? "right",
      targetHandle: edge.targetHandle ?? "left",

      data: {
        ...edge.data,
        relationship:
          edge.data?.relationship ??
          getDefaultRelationship(sourceNode, targetNode),
      },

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
