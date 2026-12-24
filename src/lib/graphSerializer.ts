import type { Edge } from "@xyflow/react";

import type { ResearchFlowNode } from "@/src/store/canvasStore";

export function serializeGraph(nodes: ResearchFlowNode[], edges: Edge[]) {
  return {
    nodes: nodes.map((node) => ({
      id: node.id,
      type: node.type ?? "researchNode",

      position: {
        x: node.position.x,
        y: node.position.y,
      },

      data: node.data,
    })),

    edges: edges.map((edge) => ({
      id: edge.id,

      source: edge.source,
      target: edge.target,

      sourceHandle: edge.sourceHandle ?? null,
      targetHandle: edge.targetHandle ?? null,

      type: edge.type ?? "smoothstep",

      data: edge.data,
    })),
  };
}
