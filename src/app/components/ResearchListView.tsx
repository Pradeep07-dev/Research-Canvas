"use client";

import { useState } from "react";

import {
  BookOpen,
  BookOpenCheck,
  FileText,
  Search,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Clock,
  CheckCircle2,
  Library,
  X,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  useCanvasStore,
  type PaperData,
  type ResearchFlowNode,
} from "@/src/store/canvasStore";

type PaperStatus = PaperData["status"];

type PaperNode = ResearchFlowNode & {
  data: {
    paper: PaperData;
  };
};

const readingStatuses: {
  id: PaperStatus;
  label: string;
  description: string;
  dotColor: string;
  textColor: string;
}[] = [
  {
    id: "unread",
    label: "Unread",
    description: "Papers waiting to be reviewed",
    dotColor: "bg-zinc-400",
    textColor: "text-muted-foreground",
  },
  {
    id: "reviewing",
    label: "Reviewing",
    description: "Papers you are currently reading",
    dotColor: "bg-amber-500",
    textColor: "text-amber-600",
  },
  {
    id: "annotated",
    label: "Annotated",
    description: "Papers you have read and annotated",
    dotColor: "bg-blue-500",
    textColor: "text-blue-600",
  },
  {
    id: "connected",
    label: "Connected",
    description: "Papers related to your other research",
    dotColor: "bg-violet-500",
    textColor: "text-violet-600",
  },
  {
    id: "synthesized",
    label: "Synthesized",
    description: "Papers incorporated into your findings",
    dotColor: "bg-emerald-500",
    textColor: "text-emerald-600",
  },
];

export default function ResearchListView() {
  const nodes = useCanvasStore((state) => state.nodes);

  const updateNode = useCanvasStore((state) => state.updateNode);

  const selectNode = useCanvasStore((state) => state.selectNode);

  const setRightPanel = useCanvasStore((state) => state.setRightPanel);

  const selectedNodeId = useCanvasStore((state) => state.selectedNodeId);

  const [query, setQuery] = useState("");

  const [collapsedGroups, setCollapsedGroups] = useState<PaperStatus[]>([]);

  const [expandedId, setExpandedId] = useState<string | null>(null);

  const paperNodes = nodes.filter(
    (node): node is PaperNode =>
      node.data.type === "paper" && Boolean(node.data.paper)
  );

  const totalPapers = paperNodes.length;

  const unreadCount = paperNodes.filter(
    (node) => node.data.paper.status === "unread"
  ).length;

  const reviewingCount = paperNodes.filter(
    (node) => node.data.paper.status === "reviewing"
  ).length;

  const reviewedCount = paperNodes.filter(
    (node) =>
      node.data.paper.status === "annotated" ||
      node.data.paper.status === "connected" ||
      node.data.paper.status === "synthesized"
  ).length;

  const progress =
    totalPapers > 0 ? Math.round((reviewedCount / totalPapers) * 100) : 0;

  const filteredNodes = paperNodes.filter(({ data: { paper } }) => {
    const searchText = [
      paper.title,
      ...paper.authors,
      paper.year,
      paper.venue,
      ...paper.tags,
    ]
      .join(" ")
      .toLowerCase();

    return searchText.includes(query.trim().toLowerCase());
  });

  const toggleGroup = (status: PaperStatus) => {
    setCollapsedGroups((previous) =>
      previous.includes(status)
        ? previous.filter((item) => item !== status)
        : [...previous, status]
    );
  };

  const handleStatusChange = (nodeId: string, status: PaperStatus) => {
    const node = useCanvasStore
      .getState()
      .nodes.find((item) => item.id === nodeId);

    const paper = node?.data.paper;

    if (!paper || paper.status === status) return;

    updateNode(nodeId, {
      paper: {
        ...paper,
        status,
      },
    });

    const statusLabel = readingStatuses.find(
      (item) => item.id === status
    )?.label;

    toast.success(`Moved to ${statusLabel}`);
  };

  const handleOpenPaper = (nodeId: string) => {
    selectNode(nodeId);
    setRightPanel(true);
  };

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-background">
      <header className="shrink-0 border-b border-border bg-card px-4 py-4 sm:px-6">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <BookOpen size={20} />
          </div>

          <div>
            <h2 className="text-sm font-semibold">Reading queue</h2>

            <p className="mt-1 text-xs text-muted-foreground">
              Organize your papers and track research progress.
            </p>
          </div>
        </div>
      </header>

      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 scrollbar-thin sm:p-6">
        <div className="mx-auto max-w-5xl space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2">
                <Library size={15} className="text-primary" />

                <span className="text-[11px] text-muted-foreground">
                  Total papers
                </span>
              </div>

              <p className="mt-3 text-2xl font-semibold tabular-nums">
                {totalPapers}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2">
                <FileText size={15} className="text-muted-foreground" />

                <span className="text-[11px] text-muted-foreground">
                  Unread
                </span>
              </div>

              <p className="mt-3 text-2xl font-semibold tabular-nums">
                {unreadCount}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2">
                <Clock size={15} className="text-amber-500" />

                <span className="text-[11px] text-muted-foreground">
                  In progress
                </span>
              </div>

              <p className="mt-3 text-2xl font-semibold tabular-nums text-amber-600">
                {reviewingCount}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2">
                <BookOpenCheck size={15} className="text-emerald-600" />

                <span className="text-[11px] text-muted-foreground">
                  Reviewed
                </span>
              </div>

              <p className="mt-3 text-2xl font-semibold tabular-nums text-emerald-600">
                {reviewedCount}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold">Reading progress</h3>

                <p className="mt-1 text-[11px] text-muted-foreground">
                  {reviewedCount} of {totalPapers} papers reviewed
                </p>
              </div>

              <span className="text-lg font-semibold tabular-nums text-primary">
                {progress}%
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Reading progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="mt-4 h-2 overflow-hidden rounded-full bg-muted"
            >
              <div
                style={{ width: `${progress}%` }}
                className="h-full rounded-full bg-primary transition-all duration-300"
              />
            </div>

            {totalPapers > 0 && progress === 100 && (
              <div className="mt-3 flex items-center gap-1.5 text-[11px] text-emerald-600">
                <CheckCircle2 size={13} />
                All papers have been reviewed.
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-card px-3 focus-within:border-primary">
              <Search size={16} className="shrink-0 text-muted-foreground" />

              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search papers, authors, tags..."
                aria-label="Search reading queue"
                className="h-10 min-w-0 flex-1 bg-transparent text-xs outline-none"
              />

              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="cursor-pointer text-muted-foreground hover:text-foreground"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                setCollapsedGroups(
                  collapsedGroups.length === readingStatuses.length
                    ? []
                    : readingStatuses.map((status) => status.id)
                )
              }
              className="shrink-0 cursor-pointer rounded-lg border border-border bg-card px-3 py-2.5 text-xs text-muted-foreground hover:bg-muted"
            >
              {collapsedGroups.length === readingStatuses.length
                ? "Expand all"
                : "Collapse all"}
            </button>
          </div>

          {totalPapers === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-5 text-center">
              <div className="flex size-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <BookOpen size={25} />
              </div>

              <h3 className="mt-4 text-sm font-semibold">
                Your reading queue is empty
              </h3>

              <p className="mt-2 max-w-sm text-xs leading-relaxed text-muted-foreground">
                Add research papers using academic search, PDF upload or manual
                entry to start tracking your reading progress.
              </p>
            </div>
          ) : filteredNodes.length === 0 ? (
            <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-border bg-card px-4 text-center">
              <Search size={24} className="text-muted-foreground" />

              <h3 className="mt-3 text-sm font-medium">No matching papers</h3>

              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-3 cursor-pointer text-xs font-medium text-primary hover:underline"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {readingStatuses.map((status) => {
                const groupNodes = filteredNodes.filter(
                  (node) => node.data.paper.status === status.id
                );

                const collapsed = collapsedGroups.includes(status.id);

                if (query.trim() && !groupNodes.length) {
                  return null;
                }

                return (
                  <section
                    key={status.id}
                    className="overflow-hidden rounded-xl border border-border bg-card"
                  >
                    <button
                      type="button"
                      aria-expanded={!collapsed}
                      onClick={() => toggleGroup(status.id)}
                      className="flex w-full cursor-pointer items-center gap-3 px-4 py-4 text-left transition-colors hover:bg-muted/30"
                    >
                      <span
                        className={`size-2.5 shrink-0 rounded-full ${status.dotColor}`}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-xs font-semibold">
                            {status.label}
                          </h3>

                          <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                            {groupNodes.length}
                          </span>
                        </div>

                        <p className="mt-1 hidden text-[11px] text-muted-foreground sm:block">
                          {status.description}
                        </p>
                      </div>

                      {collapsed ? (
                        <ChevronRight
                          size={16}
                          className="text-muted-foreground"
                        />
                      ) : (
                        <ChevronDown
                          size={16}
                          className="text-muted-foreground"
                        />
                      )}
                    </button>

                    {!collapsed && (
                      <div className="divide-y divide-border border-t border-border">
                        {groupNodes.length === 0 ? (
                          <p className="px-4 py-5 text-center text-xs text-muted-foreground">
                            No papers in this stage.
                          </p>
                        ) : (
                          groupNodes.map((node) => {
                            const paper = node.data.paper;

                            const expanded = expandedId === node.id;

                            const selected = selectedNodeId === node.id;

                            const sourceUrl =
                              paper.sourceUrl ||
                              (paper.id.startsWith("https://openalex.org/")
                                ? paper.id
                                : "");

                            return (
                              <article
                                key={node.id}
                                className={`px-4 py-4 transition-colors ${
                                  selected
                                    ? "bg-primary/5"
                                    : "hover:bg-muted/20"
                                }`}
                              >
                                <div className="flex items-start gap-3">
                                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <FileText size={17} />
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                      <div className="min-w-0 flex-1">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleOpenPaper(node.id)
                                          }
                                          className="cursor-pointer break-words text-left text-xs font-semibold leading-relaxed hover:text-primary"
                                        >
                                          {paper.title}
                                        </button>

                                        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                                          {paper.authors
                                            .slice(0, 3)
                                            .join(", ") || "Unknown authors"}

                                          {paper.authors.length > 3 &&
                                            " et al."}

                                          {" · "}

                                          {paper.year || "Unknown year"}
                                        </p>

                                        {paper.venue && (
                                          <p className="mt-1 text-[11px] text-muted-foreground">
                                            {paper.venue}
                                          </p>
                                        )}
                                      </div>

                                      <div className="relative w-fit shrink-0">
                                        <select
                                          value={paper.status}
                                          aria-label={`Reading status for ${paper.title}`}
                                          onChange={(event) =>
                                            handleStatusChange(
                                              node.id,
                                              event.target.value as PaperStatus
                                            )
                                          }
                                          className={`h-8 cursor-pointer appearance-none rounded-lg border border-border bg-card pl-3 pr-8 text-[11px] font-medium outline-none focus:border-primary ${status.textColor}`}
                                        >
                                          {readingStatuses.map((item) => (
                                            <option
                                              key={item.id}
                                              value={item.id}
                                            >
                                              {item.label}
                                            </option>
                                          ))}
                                        </select>

                                        <ChevronDown
                                          size={12}
                                          className="pointer-events-none absolute right-2.5 top-2.5 text-muted-foreground"
                                        />
                                      </div>
                                    </div>

                                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                      {paper.fullText && (
                                        <span className="rounded-md bg-emerald-500/10 px-2 py-1 text-[10px] text-emerald-600">
                                          PDF text
                                        </span>
                                      )}

                                      {paper.tags
                                        .slice(0, 3)
                                        .map((tag, index) => (
                                          <span
                                            key={`${tag}-${index}`}
                                            className="rounded-md bg-muted px-2 py-1 text-[10px] text-muted-foreground"
                                          >
                                            {tag}
                                          </span>
                                        ))}
                                    </div>

                                    <div className="mt-3 flex flex-wrap items-center gap-4">
                                      {(paper.abstract || paper.fullText) && (
                                        <button
                                          type="button"
                                          aria-expanded={expanded}
                                          onClick={() =>
                                            setExpandedId(
                                              expanded ? null : node.id
                                            )
                                          }
                                          className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                                        >
                                          {expanded
                                            ? "Hide content"
                                            : "Read paper"}

                                          {expanded ? (
                                            <ChevronDown size={12} />
                                          ) : (
                                            <ChevronRight size={12} />
                                          )}
                                        </button>
                                      )}

                                      {/^https?:\/\//i.test(sourceUrl) && (
                                        <a
                                          href={sourceUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary"
                                        >
                                          View source
                                          <ExternalLink size={11} />
                                        </a>
                                      )}
                                    </div>

                                    {expanded && (
                                      <div className="mt-4 space-y-4 rounded-lg border border-border bg-background p-3">
                                        {paper.abstract && (
                                          <div>
                                            <h4 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                              Abstract
                                            </h4>

                                            <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed">
                                              {paper.abstract}
                                            </p>
                                          </div>
                                        )}

                                        {paper.fullText && (
                                          <div>
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                              <h4 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                                Extracted PDF text
                                              </h4>

                                              {paper.pageCount && (
                                                <span className="text-[10px] text-muted-foreground">
                                                  {paper.pageCount} pages
                                                </span>
                                              )}
                                            </div>

                                            {paper.textTruncated && (
                                              <p className="mt-2 text-[11px] text-amber-600">
                                                Only part of this document was
                                                extracted.
                                              </p>
                                            )}

                                            <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-muted-foreground scrollbar-thin">
                                              {paper.fullText}
                                            </pre>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </article>
                            );
                          })
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          {totalPapers > 0 && (
            <p className="pb-2 text-center text-[11px] text-muted-foreground">
              Showing {filteredNodes.length} of {totalPapers} research papers
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
