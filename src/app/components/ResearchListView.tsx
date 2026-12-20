"use client";

import { useState } from "react";
import {
  Search,
  FileText,
  Lightbulb,
  HelpCircle,
  StickyNote,
  Layers,
  Network,
  ChevronRight,
  List,
} from "lucide-react";

import { useCanvasStore, type NodeType } from "@/src/store/canvasStore";

import {
  getNodeTitle,
  getNodeSubtitle,
  getNodeSearchText,
} from "@/src/lib/researchNodes";

import { getNodeColors } from "@/src/lib/nodeColors";

const nodeIcons = {
  paper: FileText,
  insight: Lightbulb,
  question: HelpCircle,
  note: StickyNote,
  cluster: Layers,
};

const nodeLabels = {
  paper: "Paper",
  insight: "Insight",
  question: "Question",
  note: "Note",
  cluster: "Cluster",
};

const filters: {
  value: "all" | NodeType;
  label: string;
}[] = [
  { value: "all", label: "All items" },
  { value: "paper", label: "Papers" },
  { value: "insight", label: "Insights" },
  { value: "question", label: "Questions" },
  { value: "note", label: "Notes" },
  { value: "cluster", label: "Clusters" },
];

export default function ResearchListView() {
  const nodes = useCanvasStore((state) => state.nodes);
  const edges = useCanvasStore((state) => state.edges);

  const selectNode = useCanvasStore((state) => state.selectNode);

  const selectedNodeId = useCanvasStore((state) => state.selectedNodeId);

  const [query, setQuery] = useState("");

  const [typeFilter, setTypeFilter] = useState<"all" | NodeType>("all");

  const filteredNodes = nodes.filter((node) => {
    const matchesType = typeFilter === "all" || node.data.type === typeFilter;

    const matchesSearch = getNodeSearchText(node)
      .toLowerCase()
      .includes(query.trim().toLowerCase());

    return matchesType && matchesSearch;
  });

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-background">
      <div className="shrink-0 border-b border-border bg-card px-4 py-4 sm:px-6">
        <div className="relative max-w-md">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />

          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search research items..."
            aria-label="Search research items"
            className="w-full rounded-lg border border-border bg-background py-2.5 pl-9 pr-3 text-xs outline-none focus:border-primary/40"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {filters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={typeFilter === filter.value}
              onClick={() => setTypeFilter(filter.value)}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                typeFilter === filter.value
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
        {filteredNodes.length === 0 ? (
          <div className="flex min-h-full flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <List size={23} />
            </div>

            <h3 className="text-sm font-semibold">
              {nodes.length
                ? "No matching research items"
                : "No research items yet"}
            </h3>

            <p className="mt-2 max-w-[260px] text-xs leading-relaxed text-muted-foreground">
              {nodes.length
                ? "Try a different search or filter."
                : "Add research nodes from the canvas to see them here."}
            </p>

            {nodes.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setTypeFilter("all");
                }}
                className="mt-4 cursor-pointer text-xs font-medium text-primary hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="mx-auto w-full max-w-4xl space-y-3 p-4 sm:p-6">
            {filteredNodes.map((node) => {
              const Icon = nodeIcons[node.data.type];
              const colors = getNodeColors(node.data);

              const connectionCount = edges.filter(
                (edge) => edge.source === node.id || edge.target === node.id
              ).length;

              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => selectNode(node.id)}
                  className={`block w-full min-w-0 cursor-pointer rounded-xl border bg-card p-4 text-left transition-colors ${
                    selectedNodeId === node.id
                      ? "border-primary/50 bg-primary/5"
                      : "border-border hover:border-primary/30"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex size-10 shrink-0 items-center justify-center rounded-lg border"
                      style={{
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                        color: colors.accent,
                      }}
                    >
                      <Icon size={18} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="line-clamp-2 break-words text-[13px] font-medium leading-relaxed text-foreground">
                        {getNodeTitle(node)}
                      </h3>

                      <p className="mt-1 truncate text-[11px] text-muted-foreground">
                        {getNodeSubtitle(node)}
                      </p>
                    </div>

                    <ChevronRight
                      size={16}
                      className="shrink-0 text-muted-foreground"
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="rounded-md px-2 py-1 text-[11px] font-medium"
                      style={{
                        backgroundColor: colors.background,
                        color: colors.accent,
                      }}
                    >
                      {nodeLabels[node.data.type]}
                    </span>

                    <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Network size={12} />
                      {connectionCount}{" "}
                      {connectionCount === 1 ? "connection" : "connections"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <footer className="shrink-0 border-t border-border bg-card px-4 py-3 text-[11px] text-muted-foreground sm:px-6">
        Showing {filteredNodes.length} of {nodes.length} research items
      </footer>
    </section>
  );
}
