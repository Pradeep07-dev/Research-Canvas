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

import { mockNodes, mockEdges } from "@/src/data/mockPapers";
import { normalizeEdges } from "@/src/lib/canvasEdges";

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

  createCanvas: (title: string) => string;
  switchCanvas: (id: string) => void;
  deleteCanvas: (id: string) => void;

  addRecentPaper: (paper: RecentPaper) => void;
  removeRecentPaper: (id: string) => void;
}

const initialNodes = mockNodes as ResearchFlowNode[];

const defaultCanvas: CanvasSession = {
  id: "canvas-001",
  title: "Transformer Architecture Survey",
  createdAt: "May 18, 2026",
  lastAccessed: "Just now",
  nodes: initialNodes,
  edges: normalizeEdges(mockEdges, initialNodes),
};

const defaultRecentPapers: RecentPaper[] = [
  {
    id: "rp-001",
    title: "Attention Is All You Need",
    year: 2017,
    venue: "NeurIPS",
  },
  {
    id: "rp-002",
    title: "GPT-4 Technical Report",
    year: 2023,
    venue: "arXiv",
  },
];

function updateActiveGraph(
  state: CanvasState,
  nodes: ResearchFlowNode[],
  edges: Edge[]
): Partial<CanvasState> {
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
      canvases: [defaultCanvas],

      activeCanvasId: defaultCanvas.id,

      nodes: defaultCanvas.nodes,
      edges: defaultCanvas.edges,

      selectedNodeId: null,

      sidebarCollapsed: false,
      rightPanelOpen: false,

      recentPapers: defaultRecentPapers,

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

        if (!nodeIds.length && !edgeIds.length) return;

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

      createCanvas: (title) => {
        const id = `canvas-${crypto.randomUUID()}`;

        const newCanvas: CanvasSession = {
          id,
          title: title.trim() || "Untitled workspace",
          createdAt: new Date().toLocaleDateString(),
          lastAccessed: "Just now",
          nodes: [],
          edges: [],
        };

        set((state) => ({
          canvases: [...state.canvases, newCanvas],
          activeCanvasId: id,
          nodes: [],
          edges: [],
          selectedNodeId: null,
          rightPanelOpen: false,
        }));

        return id;
      },

      switchCanvas: (id) => {
        const canvas = get().canvases.find((canvas) => canvas.id === id);

        if (!canvas) return;

        const nodes = canvas.nodes.map((node) => ({
          ...node,
          selected: false,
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
                  lastAccessed: "Just now",
                }
              : item
          ),
        }));
      },

      deleteCanvas: (id) => {
        const { canvases, activeCanvasId } = get();

        if (canvases.length <= 1) return;

        const remaining = canvases.filter((canvas) => canvas.id !== id);

        if (remaining.length === canvases.length) return;

        if (id !== activeCanvasId) {
          set({ canvases: remaining });
          return;
        }

        set({ canvases: remaining });

        get().switchCanvas(remaining[0].id);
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
      name: "research-canvas-store",

      merge: (persistedState, currentState) => {
        const saved = persistedState as Partial<CanvasState>;

        const merged = {
          ...currentState,
          ...saved,
        };

        const canvases = merged.canvases.map((canvas) => {
          const nodes = canvas.nodes.map((node) => ({
            ...node,
            selected: false,
            dragging: false,
          }));

          const edges = normalizeEdges(canvas.edges, nodes).map((edge) => ({
            ...edge,
            selected: false,
          }));

          return {
            ...canvas,
            nodes,
            edges,
          };
        });

        const activeCanvas =
          canvases.find((canvas) => canvas.id === merged.activeCanvasId) ??
          canvases[0];

        return {
          ...merged,
          canvases,
          activeCanvasId: activeCanvas?.id ?? merged.activeCanvasId,
          nodes: activeCanvas?.nodes ?? [],
          edges: activeCanvas?.edges ?? [],
          selectedNodeId: null,
          rightPanelOpen: false,
        };
      },
    }
  )
);
