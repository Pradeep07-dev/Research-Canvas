import type { Edge } from "@xyflow/react";
import type { ResearchFlowNode } from "@/src/store/canvasStore";

export const MAX_CONNECTED_NODES = 6;
export const MAX_CONTEXT_DEPTH = 2;

interface ConnectedContextOptions {
  nodes: ResearchFlowNode[];
  edges: Edge[];
  selectedNodeIds: string[];
  maxDepth?: number;
  maxNodes?: number;
}

interface QueueItem {
  id: string;
  depth: number;
}

export function getConnectedNodes({
  nodes,
  edges,
  selectedNodeIds,
  maxDepth = MAX_CONTEXT_DEPTH,
  maxNodes = MAX_CONNECTED_NODES,
}: ConnectedContextOptions): ResearchFlowNode[] {
  if (maxDepth <= 0 || maxNodes <= 0) return [];

  const nodeMap = new Map(nodes.map((node) => [node.id, node]));

  const adjacencyList = new Map<string, Set<string>>();

  for (const node of nodes) {
    adjacencyList.set(node.id, new Set());
  }

  for (const edge of edges) {
    if (!nodeMap.has(edge.source) || !nodeMap.has(edge.target)) {
      continue;
    }

    adjacencyList.get(edge.source)?.add(edge.target);
    adjacencyList.get(edge.target)?.add(edge.source);
  }

  const validSelectedIds = [...new Set(selectedNodeIds)].filter((id) =>
    nodeMap.has(id)
  );

  const visited = new Set(validSelectedIds);

  const queue: QueueItem[] = validSelectedIds.map((id) => ({
    id,
    depth: 0,
  }));

  const connectedNodes: ResearchFlowNode[] = [];

  let queueIndex = 0;

  while (queueIndex < queue.length && connectedNodes.length < maxNodes) {
    const current = queue[queueIndex++];

    if (current.depth >= maxDepth) continue;

    const neighbors = adjacencyList.get(current.id);

    if (!neighbors) continue;

    for (const neighborId of neighbors) {
      if (visited.has(neighborId)) continue;

      visited.add(neighborId);

      const neighbor = nodeMap.get(neighborId);

      if (!neighbor) continue;

      connectedNodes.push(neighbor);

      queue.push({
        id: neighborId,
        depth: current.depth + 1,
      });

      if (connectedNodes.length >= maxNodes) {
        break;
      }
    }
  }

  return connectedNodes;
}
