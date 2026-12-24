"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Library,
  Search,
  FileText,
  Globe,
  Upload,
  Pencil,
  Plus,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Network,
  BookOpen,
  X,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";

import { useCanvasStore } from "@/src/store/canvasStore";

import {
  collectLibraryPapers,
  getPaperSource,
  isSamePaper,
  addPapersToActiveWorkspace,
} from "@/src/lib/paperLibrary";

type SourceFilter = "all" | "openalex" | "pdf" | "manual" | "unknown";

type SortOption = "title" | "year" | "citations";

const sourceFilters: {
  id: SourceFilter;
  label: string;
}[] = [
  { id: "all", label: "All papers" },
  { id: "openalex", label: "OpenAlex" },
  { id: "pdf", label: "PDF uploads" },
  { id: "manual", label: "Manual entries" },
  { id: "unknown", label: "Other" },
];

const sourceConfig = {
  openalex: {
    label: "OpenAlex",
    icon: Globe,
    color: "bg-blue-500/10 text-blue-600",
  },
  pdf: {
    label: "PDF",
    icon: Upload,
    color: "bg-rose-500/10 text-rose-600",
  },
  manual: {
    label: "Manual",
    icon: Pencil,
    color: "bg-amber-500/10 text-amber-600",
  },
  unknown: {
    label: "Other",
    icon: FileText,
    color: "bg-muted text-muted-foreground",
  },
};

export default function PaperLibraryScreen() {
  const router = useRouter();

  const canvases = useCanvasStore((state) => state.canvases);

  const activeCanvasId = useCanvasStore((state) => state.activeCanvasId);

  const switchCanvas = useCanvasStore((state) => state.switchCanvas);

  const isLoading = useCanvasStore((state) => state.isLoadingWorkspaces);

  const [query, setQuery] = useState("");

  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");

  const [sortBy, setSortBy] = useState<SortOption>("title");

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [targetWorkspaceId, setTargetWorkspaceId] = useState("");

  const library = useMemo(() => collectLibraryPapers(canvases), [canvases]);

  const targetWorkspace =
    canvases.find((canvas) => canvas.id === targetWorkspaceId) ??
    canvases.find((canvas) => canvas.id === activeCanvasId) ??
    canvases[0];

  const selectedPapers = library.filter((item) =>
    selectedIds.includes(item.paper.id)
  );

  const filteredPapers = useMemo(() => {
    const searchQuery = query.trim().toLowerCase();

    return library
      .filter(({ paper }) => {
        const matchesSource =
          sourceFilter === "all" || getPaperSource(paper) === sourceFilter;

        const searchText = [
          paper.title,
          ...paper.authors,
          paper.year || "",
          paper.venue,
          ...paper.tags,
        ]
          .join(" ")
          .toLowerCase();

        return matchesSource && searchText.includes(searchQuery);
      })
      .sort((first, second) => {
        if (sortBy === "year") {
          return second.paper.year - first.paper.year;
        }

        if (sortBy === "citations") {
          return second.paper.citations - first.paper.citations;
        }

        return first.paper.title.localeCompare(second.paper.title);
      });
  }, [library, query, sourceFilter, sortBy]);

  const allVisibleSelected =
    filteredPapers.length > 0 &&
    filteredPapers.every(({ paper }) => selectedIds.includes(paper.id));

  const togglePaper = (id: string) => {
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  const toggleAll = () => {
    const visibleIds = filteredPapers.map(({ paper }) => paper.id);

    setSelectedIds((previous) =>
      allVisibleSelected
        ? previous.filter((id) => !visibleIds.includes(id))
        : [...new Set([...previous, ...visibleIds])]
    );
  };

  const openWorkspace = (id: string) => {
    switchCanvas(id);
    router.push("/");
  };

  const handleAddPapers = () => {
    if (!targetWorkspace || !selectedPapers.length) {
      return;
    }

    const state = useCanvasStore.getState();

    const workspace = state.canvases.find(
      (canvas) => canvas.id === targetWorkspace.id
    );

    if (!workspace) {
      toast.error("Workspace no longer exists.");
      return;
    }

    const existingPapers = workspace.nodes.flatMap((node) =>
      node.data.paper ? [node.data.paper] : []
    );

    const papersToAdd = selectedPapers
      .map(({ paper }) => paper)
      .filter(
        (paper) =>
          !existingPapers.some((existing) => isSamePaper(existing, paper))
      );

    if (!papersToAdd.length) {
      toast.error("Selected papers are already in this workspace.");
      return;
    }

    if (workspace.nodes.length + papersToAdd.length > 500) {
      toast.error("This workspace supports up to 500 nodes.");
      return;
    }

    try {
      if (state.activeCanvasId !== workspace.id) {
        switchCanvas(workspace.id);
      }

      const count = addPapersToActiveWorkspace(workspace.id, papersToAdd);

      if (!count) {
        toast.error("Selected papers are already in this workspace.");
        return;
      }

      setSelectedIds([]);

      toast.success(
        `${count} ${count === 1 ? "paper" : "papers"} added to ${
          workspace.title
        }`
      );

      router.push("/");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to add papers."
      );
    }
  };

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-background">
      <header className="shrink-0 border-b border-border bg-card px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Library size={22} />
            </div>

            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                Paper Library
              </h1>

              <p className="mt-1 text-xs text-muted-foreground">
                {library.length} unique papers across {canvases.length}{" "}
                workspaces
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push("/workspaces")}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium hover:bg-muted"
          >
            <Network size={15} />
            View workspaces
          </button>
        </div>
      </header>

      <div className="shrink-0 border-b border-border bg-card px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-background px-3 focus-within:border-primary">
            <Search size={16} className="shrink-0 text-muted-foreground" />

            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search papers, authors, tags..."
              aria-label="Search paper library"
              className="h-10 min-w-0 flex-1 bg-transparent text-xs outline-none"
            />

            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="cursor-pointer text-muted-foreground"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="relative shrink-0">
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortOption)}
              aria-label="Sort papers"
              className="h-10 cursor-pointer appearance-none rounded-lg border border-border bg-background pl-3 pr-8 text-xs outline-none"
            >
              <option value="title">Title A–Z</option>
              <option value="year">Newest papers</option>
              <option value="citations">Most cited</option>
            </select>

            <ChevronDown
              size={13}
              className="pointer-events-none absolute right-3 top-3.5 text-muted-foreground"
            />
          </div>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {sourceFilters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              aria-pressed={sourceFilter === filter.id}
              onClick={() => setSourceFilter(filter.id)}
              className={`shrink-0 cursor-pointer rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                sourceFilter === filter.id
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {filteredPapers.length > 0 && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={toggleAll}
              className="size-4 accent-primary"
            />
            Select all visible
          </label>

          <span className="text-xs text-muted-foreground">
            {filteredPapers.length} papers
          </span>
        </div>
      )}

      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 scrollbar-thin sm:p-6">
        {isLoading ? (
          <div
            role="status"
            className="flex h-full min-h-64 flex-col items-center justify-center gap-3"
          >
            <Loader2 size={24} className="animate-spin text-primary" />

            <p className="text-sm text-muted-foreground">
              Loading your papers...
            </p>
          </div>
        ) : filteredPapers.length === 0 ? (
          <div className="flex h-full min-h-64 flex-col items-center justify-center text-center">
            <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-muted">
              <BookOpen size={28} className="text-muted-foreground" />
            </div>

            <h2 className="text-sm font-semibold">
              {library.length
                ? "No matching papers"
                : "Your paper library is empty"}
            </h2>

            <p className="mt-2 max-w-sm text-xs leading-relaxed text-muted-foreground">
              {library.length
                ? "Try changing your search or source filter."
                : "Discover academic papers, upload PDFs or manually add research papers from your workspaces."}
            </p>

            <button
              type="button"
              onClick={() => {
                if (library.length) {
                  setQuery("");
                  setSourceFilter("all");
                } else {
                  router.push("/workspaces");
                }
              }}
              className="mt-5 cursor-pointer rounded-lg bg-primary px-4 py-2.5 text-xs font-medium text-primary-foreground"
            >
              {library.length ? "Clear filters" : "Go to workspaces"}
            </button>
          </div>
        ) : (
          <div className="mx-auto max-w-5xl space-y-3">
            {filteredPapers.map(({ paper, workspaces }) => {
              const source = sourceConfig[getPaperSource(paper)];

              const SourceIcon = source.icon;

              const selected = selectedIds.includes(paper.id);

              const expanded = expandedId === paper.id;

              const sourceUrl =
                paper.sourceUrl ||
                (paper.id.startsWith("https://openalex.org/") ? paper.id : "");

              return (
                <article
                  key={paper.id}
                  className={`rounded-xl border bg-card p-4 transition-colors sm:p-5 ${
                    selected
                      ? "border-primary/50"
                      : "border-border hover:border-primary/20"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => togglePaper(paper.id)}
                      aria-label={`Select ${paper.title}`}
                      className="mt-1 size-4 shrink-0 cursor-pointer accent-primary"
                    />

                    <div className="hidden size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary sm:flex">
                      <FileText size={19} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium ${source.color}`}
                        >
                          <SourceIcon size={11} />
                          {source.label}
                        </span>

                        {paper.fullText && (
                          <span className="rounded-md bg-emerald-500/10 px-2 py-1 text-[10px] font-medium text-emerald-600">
                            PDF text available
                          </span>
                        )}
                      </div>

                      <h2 className="mt-2 break-words text-sm font-semibold leading-relaxed">
                        {paper.title}
                      </h2>

                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {paper.authors.slice(0, 3).join(", ") ||
                          "Unknown authors"}

                        {paper.authors.length > 3 && " et al."}

                        {" · "}

                        {paper.year || "Unknown year"}
                      </p>

                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        {paper.venue && <span>{paper.venue}</span>}

                        {getPaperSource(paper) === "openalex" ? (
                          <span>
                            {paper.citations.toLocaleString()} citations
                          </span>
                        ) : (
                          <span>
                            {paper.citations > 0
                              ? `${paper.citations.toLocaleString()} citations`
                              : "Citation count unavailable"}
                          </span>
                        )}

                        <span>
                          {workspaces.length}{" "}
                          {workspaces.length === 1 ? "workspace" : "workspaces"}
                        </span>
                      </div>

                      <p
                        className={`mt-3 break-words text-xs leading-relaxed text-muted-foreground ${
                          expanded ? "" : "line-clamp-2"
                        }`}
                      >
                        {paper.abstract ||
                          (paper.fullText
                            ? "Extracted PDF text is available for this paper."
                            : "No abstract available.")}
                      </p>

                      {expanded && paper.fullText && (
                        <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-background p-3 font-sans text-xs leading-relaxed text-muted-foreground">
                          {paper.fullText}
                        </pre>
                      )}

                      {paper.tags.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {paper.tags.slice(0, 5).map((tag, index) => (
                            <span
                              key={`${tag}-${index}`}
                              className="rounded-md bg-muted px-2 py-1 text-[10px] text-muted-foreground"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        {(paper.abstract || paper.fullText) && (
                          <button
                            type="button"
                            aria-expanded={expanded}
                            onClick={() =>
                              setExpandedId(expanded ? null : paper.id)
                            }
                            className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                          >
                            {expanded ? "Show less" : "Read details"}

                            {expanded ? (
                              <ChevronUp size={12} />
                            ) : (
                              <ChevronDown size={12} />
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

                      <div className="mt-4 border-t border-border pt-3">
                        <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                          Available in
                        </p>

                        <div className="flex flex-wrap gap-2">
                          {workspaces.map((workspace) => (
                            <button
                              key={workspace.id}
                              type="button"
                              onClick={() => openWorkspace(workspace.id)}
                              className="flex max-w-full cursor-pointer items-center gap-1.5 rounded-md border border-border px-2 py-1.5 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                            >
                              <Network size={12} className="shrink-0" />

                              <span className="truncate">
                                {workspace.title}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {selectedPapers.length > 0 && (
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-card px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <p aria-live="polite" className="text-xs font-medium">
              {selectedPapers.length} selected
            </p>

            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="cursor-pointer text-xs text-muted-foreground hover:text-primary"
            >
              Clear
            </button>
          </div>

          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
            <select
              value={targetWorkspace?.id ?? ""}
              onChange={(event) => setTargetWorkspaceId(event.target.value)}
              aria-label="Destination workspace"
              className="h-10 min-w-0 flex-1 cursor-pointer rounded-lg border border-border bg-background px-3 text-xs outline-none sm:max-w-56"
            >
              {!canvases.length && (
                <option value="">No workspaces available</option>
              )}

              {canvases.map((canvas) => (
                <option key={canvas.id} value={canvas.id}>
                  {canvas.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!targetWorkspace}
              onClick={handleAddPapers}
              className="flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={15} />
              Add to workspace
            </button>
          </div>
        </footer>
      )}
    </section>
  );
}
