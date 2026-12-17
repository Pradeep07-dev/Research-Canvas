import type { ResearchNodeData } from "@/src/store/canvasStore";

const nodeColors = {
  paper: {
    background: "#FFFFFF",
    border: "#D8CEF2",
    accent: "#7957C7",
    edge: "#B0A0DC",
  },
  insight: {
    background: "#F1EDFF",
    border: "#D4C7F2",
    accent: "#7957C7",
    edge: "#B0A0DC",
  },
  question: {
    background: "#FFFAEB",
    border: "#ECD49B",
    accent: "#C58A19",
    edge: "#D9B66A",
  },
  note: {
    background: "#EFFAF5",
    border: "#B3DBCB",
    accent: "#289773",
    edge: "#83BDA8",
  },
  cluster: {
    background: "#F0F5FF",
    border: "#B9CCEF",
    accent: "#5278C4",
    edge: "#92ACDD",
  },
};

export function getNodeColors(data: ResearchNodeData) {
  if (data.type === "insight" && data.insight?.type === "contradiction") {
    return {
      background: "#FFF1F3",
      border: "#F2C4CD",
      accent: "#BE4260",
      edge: "#DDA0AE",
    };
  }

  return nodeColors[data.type] ?? nodeColors.paper;
}
