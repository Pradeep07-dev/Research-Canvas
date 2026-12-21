import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  applyNodeChanges,
  applyEdgeChanges,
  type Node,
  type Edge,
  type NodeChange,
  type EdgeChange,
} from "@xyflow/react";

import { normalizeEdges } from "@/src/lib/canvasEdges";

import {
  getWorkspaces,
  createWorkspace,
  renameWorkspace,
  deleteWorkspace,
} from "@/src/lib/actions/workspaceActions";

import { saveWorkspaceGraph } from "@/src/lib/actions/graphActions";
import { toCanvasSession } from "@/src/lib/workspaceMapper";
import { serializeGraph } from "@/src/lib/graphSerializer";

export type NodeType = "paper" | "insight" | "question" | "note" | "cluster";

export interface PaperData {
  id: string;
  title: string;
  authors: string[];
  year: number;
  venue: string;
  abstract: string;
  tags: string[];
  citations: number;
  aiSummary: string;
  status: "unread" | "reviewing" | "annotated" | "connected" | "synthesized";
  source?: "openalex" | "pdf" | "manual";
  sourceUrl?: string;
  fullText?: string;
  fileName?: string;
  pageCount?: number;
  textTruncated?: boolean;
}

export interface InsightData {
  id: string;
  content: string;
  sourceIds: string[];
  type: "synthesis" | "contradiction" | "gap" | "theme";
  confidence: number;
}

export interface QuestionData {
  id: string;
  text: string;
  relatedPaperIds: string[];
  answered: boolean;
  answer?: string;
}

export interface NoteData {
  id: string;
  content: string;
  color: string;
}

export interface ClusterData {
  id: string;
  label: string;
  paperCount: number;
  theme: string;
}

export interface ResearchNodeData extends Record<string, unknown> {
  type: NodeType;
  paper?: PaperData;
  insight?: InsightData;
  question?: QuestionData;
  note?: NoteData;
  cluster?: ClusterData;
  selected?: boolean;
}

export type ResearchFlowNode = Node<ResearchNodeData>;

export interface CanvasSession {
  id: string;
  title: string;
  createdAt: string;
  lastAccessed: string;
  nodes: ResearchFlowNode[];
  edges: Edge[];
}

export interface RecentPaper {
  id: string;
  title: string;
  year: number;
  venue?: string;
}

export interface CanvasState {
  canvases: CanvasSession[];
  activeCanvasId: string;

  nodes: ResearchFlowNode[];
  edges: Edge[];

  selectedNodeId: string | null;
  sidebarCollapsed: boolean;
  rightPanelOpen: boolean;
  recentPapers: RecentPaper[];

  isLoadingWorkspaces: boolean;
  workspaceError: string | null;

  setNodes: (nodes: ResearchFlowNode[]) => void;
  setEdges: (edges: Edge[]) => void;

  onNodesChange: (changes: NodeChange<ResearchFlowNode>[]) => void;

  onEdgesChange: (changes: EdgeChange<Edge>[]) => void;

  selectNode: (id: string | null) => void;

  toggleSidebar: () => void;

  setSidebarCollapsed: (collapsed: boolean) => void;

  setRightPanel: (open: boolean) => void;

  addNode: (node: ResearchFlowNode) => void;

  updateNode: (id: string, data: Partial<ResearchNodeData>) => void;

  removeNode: (id: string) => void;
  removeEdge: (id: string) => void;

  removeElements: (nodeIds: string[], edgeIds: string[]) => void;

  deleteSelectedElements: () => void;

  loadWorkspaces: () => Promise<void>;

  createCanvas: (title: string) => Promise<string>;

  renameCanvas: (id: string, title: string) => Promise<void>;

  switchCanvas: (id: string) => void;

  deleteCanvas: (id: string) => Promise<void>;

  saveCanvas: (id: string) => Promise<void>;

  addRecentPaper: (paper: RecentPaper) => void;

  removeRecentPaper: (id: string) => void;
}

function updateActiveGraph(
  state: CanvasState,
  nodes: ResearchFlowNode[],
  edges: Edge[]
): Partial<CanvasState> {
  if (!state.activeCanvasId) {
    return {};
  }

  const nodeIds = new Set(nodes.map((node) => node.id));

  const validEdges = edges.filter(
    (edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target)
  );

  const selectedNodeExists =
    state.selectedNodeId !== null && nodeIds.has(state.selectedNodeId);

  return {
    nodes,

    edges: validEdges,

    selectedNodeId: selectedNodeExists ? state.selectedNodeId : null,

    rightPanelOpen: selectedNodeExists && state.rightPanelOpen,

    canvases: state.canvases.map((canvas) =>
      canvas.id === state.activeCanvasId
        ? {
            ...canvas,
            nodes,
            edges: validEdges,
          }
        : canvas
    ),
  };
}

export const useCanvasStore = create<CanvasState>()(
  persist(
    (set, get) => ({
      canvases: [],
      activeCanvasId: "",

      nodes: [],
      edges: [],

      selectedNodeId: null,
      sidebarCollapsed: false,
      rightPanelOpen: false,
      recentPapers: [],

      isLoadingWorkspaces: true,
      workspaceError: null,

      setNodes: (nodes) => {
        set((state) => updateActiveGraph(state, nodes, state.edges));
      },

      setEdges: (edges) => {
        set((state) => updateActiveGraph(state, state.nodes, edges));
      },

      onNodesChange: (changes) => {
        set((state) => {
          const nodes = applyNodeChanges(changes, state.nodes);

          return updateActiveGraph(state, nodes, state.edges);
        });
      },

      onEdgesChange: (changes) => {
        set((state) => {
          const edges = applyEdgeChanges(changes, state.edges);

          return updateActiveGraph(state, state.nodes, edges);
        });
      },

      addNode: (node) => {
        set((state) =>
          updateActiveGraph(state, [...state.nodes, node], state.edges)
        );
      },

      updateNode: (id, data) => {
        set((state) => {
          const nodes = state.nodes.map((node) =>
            node.id === id
              ? {
                  ...node,
                  data: {
                    ...node.data,
                    ...data,
                  },
                }
              : node
          );

          return updateActiveGraph(state, nodes, state.edges);
        });
      },

      removeNode: (id) => {
        get().removeElements([id], []);
      },

      removeEdge: (id) => {
        get().removeElements([], [id]);
      },

      removeElements: (nodeIds, edgeIds) => {
        const removedNodes = new Set(nodeIds);
        const removedEdges = new Set(edgeIds);

        set((state) => {
          const nodes = state.nodes.filter(
            (node) => !removedNodes.has(node.id)
          );

          const edges = state.edges.filter(
            (edge) =>
              !removedEdges.has(edge.id) &&
              !removedNodes.has(edge.source) &&
              !removedNodes.has(edge.target)
          );

          return updateActiveGraph(state, nodes, edges);
        });
      },

      deleteSelectedElements: () => {
        const { nodes, edges, removeElements } = get();

        const nodeIds = nodes
          .filter((node) => node.selected)
          .map((node) => node.id);

        const edgeIds = edges
          .filter((edge) => edge.selected)
          .map((edge) => edge.id);

        if (nodeIds.length === 0 && edgeIds.length === 0) {
          return;
        }

        removeElements(nodeIds, edgeIds);
      },

      selectNode: (id) => {
        set({
          selectedNodeId: id,
          rightPanelOpen: id !== null,
        });
      },

      toggleSidebar: () => {
        set((state) => ({
          sidebarCollapsed: !state.sidebarCollapsed,
        }));
      },

      setSidebarCollapsed: (collapsed) => {
        set({
          sidebarCollapsed: collapsed,
        });
      },

      setRightPanel: (open) => {
        set({
          rightPanelOpen: open,
        });
      },

      saveCanvas: async (id) => {
        const canvas = get().canvases.find((canvas) => canvas.id === id);

        if (!canvas) {
          throw new Error("Workspace not found");
        }

        const graph = serializeGraph(canvas.nodes, canvas.edges);

        const result = await saveWorkspaceGraph(id, graph);

        set((state) => ({
          canvases: state.canvases.map((canvas) =>
            canvas.id === id
              ? {
                  ...canvas,
                  lastAccessed: new Date(result.updatedAt).toISOString(),
                }
              : canvas
          ),
        }));
      },

      loadWorkspaces: async () => {
        set({
          isLoadingWorkspaces: true,
          workspaceError: null,
          canvases: [],
          activeCanvasId: "",
          nodes: [],
          edges: [],
          recentPapers: [],
          selectedNodeId: null,
          rightPanelOpen: false,
        });

        try {
          const workspaces = await getWorkspaces();

          const canvases: CanvasSession[] = workspaces.map((workspace) =>
            toCanvasSession(workspace)
          );

          const activeCanvas = canvases[0];

          set({
            canvases,

            activeCanvasId: activeCanvas?.id ?? "",

            nodes: activeCanvas?.nodes ?? [],

            edges: activeCanvas?.edges ?? [],

            selectedNodeId: null,
            rightPanelOpen: false,
          });
        } catch (error) {
          console.error("Failed to load workspaces:", error);

          set({
            workspaceError: "Unable to load your workspaces.",
          });
        } finally {
          set({
            isLoadingWorkspaces: false,
          });
        }
      },

      createCanvas: async (title) => {
        const workspace = await createWorkspace(
          title.trim() || "Untitled workspace"
        );

        const canvas = toCanvasSession(workspace);

        set((state) => ({
          canvases: [...state.canvases, canvas],

          activeCanvasId: canvas.id,

          nodes: [],
          edges: [],

          selectedNodeId: null,
          rightPanelOpen: false,
        }));

        return canvas.id;
      },

      renameCanvas: async (id, title) => {
        const workspace = await renameWorkspace(id, title);

        set((state) => ({
          canvases: state.canvases.map((canvas) =>
            canvas.id === id
              ? {
                  ...canvas,

                  title: workspace.title,

                  lastAccessed: new Date(workspace.updatedAt).toISOString(),
                }
              : canvas
          ),
        }));
      },

      switchCanvas: (id) => {
        const canvas = get().canvases.find((canvas) => canvas.id === id);

        if (!canvas) return;

        const nodes = canvas.nodes.map((node) => ({
          ...node,
          selected: false,
          dragging: false,
        }));

        const edges = normalizeEdges(canvas.edges, nodes).map((edge) => ({
          ...edge,
          selected: false,
        }));

        set((state) => ({
          activeCanvasId: id,

          nodes,
          edges,

          selectedNodeId: null,
          rightPanelOpen: false,

          canvases: state.canvases.map((item) =>
            item.id === id
              ? {
                  ...item,
                  nodes,
                  edges,
                }
              : item
          ),
        }));
      },

      deleteCanvas: async (id) => {
        await deleteWorkspace(id);

        set((state) => {
          const remaining = state.canvases.filter((canvas) => canvas.id !== id);

          if (state.activeCanvasId !== id) {
            return {
              canvases: remaining,
            };
          }

          const nextCanvas = remaining[0];

          const nodes = (nextCanvas?.nodes ?? []).map((node) => ({
            ...node,
            selected: false,
            dragging: false,
          }));

          const edges = normalizeEdges(nextCanvas?.edges ?? [], nodes).map(
            (edge) => ({
              ...edge,
              selected: false,
            })
          );

          return {
            canvases: remaining.map((canvas) =>
              canvas.id === nextCanvas?.id
                ? {
                    ...canvas,
                    nodes,
                    edges,
                  }
                : canvas
            ),

            activeCanvasId: nextCanvas?.id ?? "",

            nodes,
            edges,

            selectedNodeId: null,
            rightPanelOpen: false,
          };
        });
      },

      addRecentPaper: (paper) => {
        set((state) => ({
          recentPapers: [
            paper,

            ...state.recentPapers.filter((item) => item.id !== paper.id),
          ].slice(0, 20),
        }));
      },

      removeRecentPaper: (id) => {
        set((state) => ({
          recentPapers: state.recentPapers.filter((paper) => paper.id !== id),
        }));
      },
    }),

    {
      name: "research-canvas-preferences",

      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
