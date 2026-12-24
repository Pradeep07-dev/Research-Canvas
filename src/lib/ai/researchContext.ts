import type { Edge } from "@xyflow/react";
import type { ResearchFlowNode } from "@/src/store/canvasStore";

import { getConnectedNodes } from "./connectedContext";
import { getNodeTitle } from "@/src/lib/researchNodes";

export const MAX_CONTEXT_NODES = 8;

const MAX_NODE_CONTENT_LENGTH = 4000;
const MAX_PDF_EXCERPT_LENGTH = 2500;

interface ResearchContextOptions {
  nodes: ResearchFlowNode[];
  edges: Edge[];
  selectedNodeIds: string[];
  includeConnected?: boolean;
}

export function buildNodeContext(node: ResearchFlowNode): string {
  const { data } = node;

  switch (data.type) {
    case "paper": {
      const paper = data.paper;

      if (!paper) return "";

      const hasFullText = Boolean(paper.fullText?.trim());
      const hasAbstract = Boolean(paper.abstract.trim());

      const evidenceType = hasFullText
        ? "Extracted PDF excerpt"
        : hasAbstract
        ? "Abstract only"
        : "Metadata only";

      return [
        "Type: Research paper",
        `Node ID: ${node.id}`,
        `Title: ${paper.title}`,
        `Authors: ${paper.authors.join(", ") || "Unknown"}`,
        `Year: ${paper.year || "Unknown"}`,
        `Venue: ${paper.venue || "Unknown"}`,
        `Source: ${paper.source ?? "Unknown"}`,
        `Source URL: ${paper.sourceUrl || "Not available"}`,
        `Available evidence: ${evidenceType}`,
        `Tags: ${paper.tags.join(", ")}`,
        ...(hasFullText
          ? [
              `PDF excerpt: ${paper.fullText!.slice(
                0,
                MAX_PDF_EXCERPT_LENGTH
              )}`,
              "Note: This excerpt may not represent the complete paper.",
            ]
          : []),
        `Abstract: ${paper.abstract || "Not available"}`,
        `Summary: ${paper.aiSummary || "Not available"}`,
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
        `Paper count: ${cluster.paperCount}`,
      ].join("\n");
    }

    default:
      return "";
  }
}

function formatNodes(nodes: ResearchFlowNode[]): string {
  return nodes
    .map((node, index) => {
      const content = buildNodeContext(node);

      if (!content) return "";

      return [
        `Research item ${index + 1}:`,
        content.slice(0, MAX_NODE_CONTENT_LENGTH),
      ].join("\n");
    })
    .filter(Boolean)
    .join("\n\n---\n\n");
}

export function buildResearchContext({
  nodes,
  edges,
  selectedNodeIds,
  includeConnected = false,
}: ResearchContextOptions) {
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));

  const selectedNodes = [...new Set(selectedNodeIds)]
    .map((id) => nodeMap.get(id))
    .filter((node): node is ResearchFlowNode => node !== undefined)
    .slice(0, MAX_CONTEXT_NODES);

  const connectedNodes = includeConnected
    ? getConnectedNodes({
        nodes,
        edges,
        selectedNodeIds: selectedNodes.map((node) => node.id),
      })
    : [];

  const contextNodes = [...selectedNodes, ...connectedNodes];

  const contextNodeIds = new Set(contextNodes.map((node) => node.id));

  const relationships = edges
    .filter(
      (edge) =>
        contextNodeIds.has(edge.source) && contextNodeIds.has(edge.target)
    )
    .map((edge) => {
      const source = nodeMap.get(edge.source);
      const target = nodeMap.get(edge.target);

      if (!source || !target) return "";

      const relationship =
        typeof edge.data?.relationship === "string"
          ? edge.data.relationship
          : "related";

      return [
        `${getNodeTitle(source)} (${source.id})`,
        `--[${relationship}]-->`,
        `${getNodeTitle(target)} (${target.id})`,
      ].join(" ");
    })
    .filter(Boolean);

  const sections: string[] = [];

  if (selectedNodes.length) {
    sections.push(`SELECTED RESEARCH:\n\n${formatNodes(selectedNodes)}`);
  }

  if (connectedNodes.length) {
    sections.push(`CONNECTED RESEARCH:\n\n${formatNodes(connectedNodes)}`);
  }

  if (relationships.length) {
    sections.push(
      `USER-DEFINED RESEARCH RELATIONSHIPS:\n\n${relationships.join("\n")}`
    );
  }

  return {
    context: sections.join("\n\n"),
    selectedNodes,
    connectedNodes,
  };
}
