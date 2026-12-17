import type { ResearchFlowNode } from "@/src/store/canvasStore";

export function getNodeTitle(node: ResearchFlowNode): string {
  const { data } = node;

  switch (data.type) {
    case "paper":
      return data.paper?.title || "Untitled paper";

    case "insight":
      return data.insight?.content || "Untitled insight";

    case "question":
      return data.question?.text || "Untitled question";

    case "note":
      return data.note?.content || "Untitled note";

    case "cluster":
      return data.cluster?.label || "Untitled cluster";

    default:
      return "Untitled research item";
  }
}

export function getNodeSubtitle(node: ResearchFlowNode): string {
  const { data } = node;

  switch (data.type) {
    case "paper":
      return [
        data.paper?.authors.slice(0, 2).join(", "),
        data.paper?.year,
        data.paper?.venue,
      ]
        .filter(Boolean)
        .join(" · ");

    case "insight":
      return `AI ${data.insight?.type ?? "insight"}`;

    case "question":
      return data.question?.answered ? "Answered question" : "Open question";

    case "note":
      return "Research note";

    case "cluster":
      return data.cluster?.theme || "Research cluster";

    default:
      return "";
  }
}

export function getNodeSearchText(node: ResearchFlowNode): string {
  const { data } = node;

  return [
    getNodeTitle(node),
    getNodeSubtitle(node),
    data.type,
    data.paper?.abstract,
    data.paper?.aiSummary,
    data.paper?.authors.join(" "),
    data.paper?.tags.join(" "),
    data.question?.answer,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}
