import type { ResearchFlowNode } from "@/src/store/canvasStore";

export const MAX_CONTEXT_NODES = 8;

export function buildNodeContext(node: ResearchFlowNode): string {
  const { data } = node;

  switch (data.type) {
    case "paper": {
      const paper = data.paper;

      if (!paper) return "";

      return [
        "Type: Research paper",
        `Node ID: ${node.id}`,
        `Title: ${paper.title}`,
        `Authors: ${paper.authors.join(", ")}`,
        `Year: ${paper.year}`,
        `Venue: ${paper.venue}`,
        `Abstract: ${paper.abstract}`,
        `Summary: ${paper.aiSummary}`,
        `Tags: ${paper.tags.join(", ")}`,
      ].join("\n");
    }

    case "insight": {
      const insight = data.insight;

      if (!insight) return "";

      return [
        "Type: Research insight",
        `Node ID: ${node.id}`,
        `Category: ${insight.type}`,
        `Content: ${insight.content}`,
        `Source IDs: ${insight.sourceIds.join(", ")}`,
      ].join("\n");
    }

    case "question": {
      const question = data.question;

      if (!question) return "";

      return [
        "Type: Research question",
        `Node ID: ${node.id}`,
        `Question: ${question.text}`,
        `Answered: ${question.answered ? "Yes" : "No"}`,
        `Answer: ${question.answer ?? "Not answered"}`,
      ].join("\n");
    }

    case "note": {
      const note = data.note;

      if (!note) return "";

      return [
        "Type: Research note",
        `Node ID: ${node.id}`,
        `Content: ${note.content}`,
      ].join("\n");
    }

    case "cluster": {
      const cluster = data.cluster;

      if (!cluster) return "";

      return [
        "Type: Research cluster",
        `Node ID: ${node.id}`,
        `Label: ${cluster.label}`,
        `Theme: ${cluster.theme}`,
      ].join("\n");
    }

    default:
      return "";
  }
}

export function buildResearchContext(
  nodes: ResearchFlowNode[],
  selectedNodeIds: string[]
): string {
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));

  return [...new Set(selectedNodeIds)]
    .slice(0, MAX_CONTEXT_NODES)
    .map((id) => nodeMap.get(id))
    .filter((node): node is ResearchFlowNode => node !== undefined)
    .map((node, index) => {
      const content = buildNodeContext(node);

      return content
        ? `Research item ${index + 1}:\n${content.slice(0, 4000)}`
        : "";
    })
    .filter(Boolean)
    .join("\n\n---\n\n");
}
