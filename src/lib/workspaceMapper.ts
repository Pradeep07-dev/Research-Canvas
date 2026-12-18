import type { Edge } from "@xyflow/react";

import type { Workspace, ResearchNode, ResearchEdge } from "@/src/db/schema";

import type { CanvasSession, ResearchFlowNode } from "@/src/store/canvasStore";

import { normalizeEdges } from "@/src/lib/canvasEdges";

type WorkspaceWithGraph = Workspace & {
  nodes?: ResearchNode[];
  edges?: ResearchEdge[];
};

export function toCanvasSession(workspace: WorkspaceWithGraph): CanvasSession {
  const nodes: ResearchFlowNode[] = (workspace.nodes ?? []).map((node) => ({
    id: node.id,
    type: node.type,
    position: node.position,
    data: node.data,
  }));

  const edges: Edge[] = (workspace.edges ?? []).map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,

    sourceHandle: edge.sourceHandle,
    targetHandle: edge.targetHandle,

    type: edge.type,

    data: edge.data ?? undefined,
  }));

  return {
    id: workspace.id,
    title: workspace.title,

    createdAt: new Date(workspace.createdAt).toLocaleDateString(),

    lastAccessed: new Date(workspace.updatedAt).toLocaleDateString(),

    nodes,

    edges: normalizeEdges(edges, nodes),
  };
}
