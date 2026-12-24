import {
  useCanvasStore,
  type PaperData,
  type CanvasSession,
  type ResearchFlowNode,
} from "@/src/store/canvasStore";

export interface LibraryPaper {
  paper: PaperData;
  workspaces: {
    id: string;
    title: string;
  }[];
}

function normalizeTitle(title: string): string {
  return title
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function getPaperSource(
  paper: PaperData
): "openalex" | "pdf" | "manual" | "unknown" {
  if (paper.source) return paper.source;

  if (paper.id.startsWith("https://openalex.org/")) {
    return "openalex";
  }

  return "unknown";
}

export function isSamePaper(first: PaperData, second: PaperData): boolean {
  if (first.id === second.id) return true;

  if (
    first.sourceUrl &&
    second.sourceUrl &&
    first.sourceUrl.trim() === second.sourceUrl.trim()
  ) {
    return true;
  }

  const firstTitle = normalizeTitle(first.title);
  const secondTitle = normalizeTitle(second.title);

  if (!firstTitle || firstTitle !== secondTitle) {
    return false;
  }

  if (first.year && second.year && first.year !== second.year) {
    return false;
  }

  return true;
}

export function collectLibraryPapers(
  canvases: CanvasSession[]
): LibraryPaper[] {
  const library: LibraryPaper[] = [];

  for (const canvas of canvases) {
    for (const node of canvas.nodes) {
      const paper = node.data.paper;

      if (node.data.type !== "paper" || !paper) {
        continue;
      }

      const existing = library.find((item) => isSamePaper(item.paper, paper));

      if (existing) {
        if (
          !existing.workspaces.some((workspace) => workspace.id === canvas.id)
        ) {
          existing.workspaces.push({
            id: canvas.id,
            title: canvas.title,
          });
        }

        if (
          (paper.fullText?.length ?? 0) > (existing.paper.fullText?.length ?? 0)
        ) {
          existing.paper = paper;
        } else if (
          !existing.paper.fullText &&
          !existing.paper.abstract &&
          paper.abstract
        ) {
          existing.paper = paper;
        }

        continue;
      }

      library.push({
        paper,
        workspaces: [
          {
            id: canvas.id,
            title: canvas.title,
          },
        ],
      });
    }
  }

  return library;
}

export function addPapersToActiveWorkspace(
  workspaceId: string,
  papers: PaperData[]
): number {
  const state = useCanvasStore.getState();

  if (state.activeCanvasId !== workspaceId) {
    throw new Error("The active workspace has changed.");
  }

  const existingPapers = state.nodes.flatMap((node) =>
    node.data.paper ? [node.data.paper] : []
  );

  const papersToImport: PaperData[] = [];

  for (const paper of papers) {
    const alreadyExists = [...existingPapers, ...papersToImport].some(
      (existing) => isSamePaper(existing, paper)
    );

    if (!alreadyExists) {
      papersToImport.push(paper);
    }
  }

  if (papersToImport.length === 0) {
    return 0;
  }

  if (state.nodes.length + papersToImport.length > 500) {
    throw new Error("This workspace supports up to 500 nodes.");
  }

  const startX =
    state.nodes.length > 0
      ? Math.max(
          ...state.nodes.map(
            (node) => node.position.x + (node.measured?.width ?? 300)
          )
        ) + 100
      : 100;

  const newNodes: ResearchFlowNode[] = papersToImport.map((paper, index) => ({
    id: crypto.randomUUID(),
    type: "researchNode",
    position: {
      x: startX + (index % 3) * 340,
      y: 100 + Math.floor(index / 3) * 340,
    },
    data: {
      type: "paper",
      paper: {
        ...paper,
        status: "unread",
      },
    },
  }));

  state.setNodes([...state.nodes, ...newNodes]);

  return newNodes.length;
}
