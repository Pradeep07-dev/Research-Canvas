import type { Workspace } from "@/src/db/schema";
import type { CanvasSession } from "@/src/store/canvasStore";

export function toCanvasSession(workspace: Workspace): CanvasSession {
  return {
    id: workspace.id,
    title: workspace.title,

    createdAt: new Date(workspace.createdAt).toLocaleDateString(),

    lastAccessed: new Date(workspace.updatedAt).toLocaleDateString(),

    nodes: [],
    edges: [],
  };
}
