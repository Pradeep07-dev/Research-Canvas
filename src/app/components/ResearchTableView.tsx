"use client";

import { useState } from "react";
import {
  Search,
  FileText,
  Lightbulb,
  HelpCircle,
  StickyNote,
  Layers,
  Trash2,
  ChevronDown,
  Table2,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  useCanvasStore,
  type NodeType,
  type ResearchFlowNode,
} from "@/src/store/canvasStore";

import {
  getNodeTitle,
  getNodeSubtitle,
  getNodeSearchText,
} from "@/src/lib/researchNodes";

import { getNodeColors } from "@/src/lib/nodeColors";
import ConfirmDialog from "@/src/components/ui/ConfirmDialog";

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
  { value: "all", label: "All types" },
  { value: "paper", label: "Papers" },
  { value: "insight", label: "Insights" },
  { value: "question", label: "Questions" },
  { value: "note", label: "Notes" },
  { value: "cluster", label: "Clusters" },
];

export default function ResearchTableView() {
  const nodes = useCanvasStore((state) => state.nodes);
  const edges = useCanvasStore((state) => state.edges);

  const selectNode = useCanvasStore((state) => state.selectNode);

  const removeNode = useCanvasStore((state) => state.removeNode);

  const selectedNodeId = useCanvasStore((state) => state.selectedNodeId);

  const [query, setQuery] = useState("");

  const [typeFilter, setTypeFilter] = useState<"all" | NodeType>("all");

  const [nodeToDelete, setNodeToDelete] = useState<ResearchFlowNode | null>(
    null
  );

  const filteredNodes = nodes.filter((node) => {
    const matchesType = typeFilter === "all" || node.data.type === typeFilter;

    const matchesSearch = getNodeSearchText(node)
      .toLowerCase()
      .includes(query.trim().toLowerCase());

    return matchesType && matchesSearch;
  });

  const handleDelete = () => {
    if (!nodeToDelete) return;

    removeNode(nodeToDelete.id);
    toast.success("Research item deleted");
  };

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-background">
      <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-border bg-card px-4 py-4 sm:px-6">
        <div className="relative min-w-0 flex-1 sm:max-w-[320px]">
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

        <div className="relative">
          <select
            value={typeFilter}
            onChange={(event) =>
              setTypeFilter(event.target.value as "all" | NodeType)
            }
            aria-label="Filter research items by type"
            className="cursor-pointer appearance-none rounded-lg border border-border bg-card py-2.5 pl-3 pr-8 text-xs text-foreground outline-none focus:border-primary/40"
          >
            {filters.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </select>

          <ChevronDown
            size={13}
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
        </div>

        <span className="ml-auto hidden text-xs text-muted-foreground md:block">
          {nodes.length} research items
        </span>
      </div>

      <div className="min-h-0 min-w-0 flex-1 overflow-auto">
        {filteredNodes.length === 0 ? (
          <div className="flex min-h-full flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Table2 size={23} />
            </div>

            <h3 className="text-sm font-semibold">
              {nodes.length
                ? "No matching research items"
                : "No research items yet"}
            </h3>

            <p className="mt-2 max-w-[260px] text-xs leading-relaxed text-muted-foreground">
              {nodes.length
                ? "Try a different search or change the selected filter."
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
          <table className="w-full min-w-[560px] table-fixed border-collapse text-left">
            <thead className="sticky top-0 z-10 border-b border-border bg-background">
              <tr className="text-[11px] font-medium text-muted-foreground">
                <th className="w-[52%] px-4 py-3 font-medium sm:px-6">Name</th>

                <th className="w-[22%] px-3 py-3 font-medium">Type</th>

                <th className="w-[18%] px-3 py-3 font-medium">Connections</th>

                <th className="w-[8%] px-3 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredNodes.map((node) => {
                const Icon = nodeIcons[node.data.type];
                const colors = getNodeColors(node.data);

                const connectionCount = edges.filter(
                  (edge) => edge.source === node.id || edge.target === node.id
                ).length;

                return (
                  <tr
                    key={node.id}
                    className={`border-b border-border transition-colors ${
                      selectedNodeId === node.id
                        ? "bg-primary/5"
                        : "bg-card hover:bg-muted/40"
                    }`}
                  >
                    <td className="px-4 py-4 sm:px-6">
                      <button
                        type="button"
                        onClick={() => selectNode(node.id)}
                        className="flex w-full min-w-0 cursor-pointer items-center gap-3 text-left"
                      >
                        <div
                          className="flex size-9 shrink-0 items-center justify-center rounded-lg border"
                          style={{
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                            color: colors.accent,
                          }}
                        >
                          <Icon size={16} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p
                            title={getNodeTitle(node)}
                            className="truncate text-[13px] font-medium text-foreground"
                          >
                            {getNodeTitle(node)}
                          </p>

                          <p className="mt-1 truncate text-[11px] text-muted-foreground">
                            {getNodeSubtitle(node)}
                          </p>
                        </div>
                      </button>
                    </td>

                    <td className="px-3 py-4">
                      <span
                        className="inline-flex rounded-md px-2 py-1 text-[11px] font-medium"
                        style={{
                          backgroundColor: colors.background,
                          color: colors.accent,
                        }}
                      >
                        {nodeLabels[node.data.type]}
                      </span>
                    </td>

                    <td className="px-3 py-4 text-xs text-muted-foreground">
                      {connectionCount}
                    </td>

                    <td className="px-3 py-4">
                      <button
                        type="button"
                        title="Delete research item"
                        aria-label={`Delete ${getNodeTitle(node)}`}
                        onClick={() => setNodeToDelete(node)}
                        className="flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <footer className="shrink-0 border-t border-border bg-card px-4 py-3 text-[11px] text-muted-foreground sm:px-6">
        Showing {filteredNodes.length} of {nodes.length} research items
      </footer>

      <ConfirmDialog
        open={nodeToDelete !== null}
        title="Delete research item?"
        description={`Are you sure you want to delete "${
          nodeToDelete ? getNodeTitle(nodeToDelete) : ""
        }"? Its connections will also be removed.`}
        confirmLabel="Delete item"
        variant="danger"
        onClose={() => setNodeToDelete(null)}
        onConfirm={handleDelete}
      />
    </section>
  );
}
