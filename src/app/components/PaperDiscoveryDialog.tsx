"use client";

import { useEffect, useRef, useState } from "react";
import {
  Search,
  X,
  BookOpen,
  Loader2,
  ExternalLink,
  Plus,
  Check,
  AlertCircle,
  Upload,
  Pencil,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  useCanvasStore,
  type PaperData,
  type ResearchFlowNode,
} from "@/src/store/canvasStore";

import PaperImportForm from "./PaperImportForm";

interface PaperDiscoveryDialogProps {
  workspaceId: string;
  onClose: () => void;
  onImported: () => void;
}

type ImportTab = "search" | "pdf" | "manual";

const importTabs = [
  {
    id: "search",
    label: "Search Papers",
    icon: Search,
  },
  {
    id: "pdf",
    label: "Upload PDF",
    icon: Upload,
  },
  {
    id: "manual",
    label: "Manual Entry",
    icon: Pencil,
  },
] as const;

export default function PaperDiscoveryDialog({
  workspaceId,
  onClose,
  onImported,
}: PaperDiscoveryDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const nodes = useCanvasStore((state) => state.nodes);

  const [activeTab, setActiveTab] = useState<ImportTab>("search");

  const [query, setQuery] = useState("");
  const [papers, setPapers] = useState<PaperData[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const existingPaperIds = new Set(
    nodes.flatMap((node) => (node.data.paper ? [node.data.paper.id] : []))
  );

  const availablePapers = papers.filter(
    (paper) => !existingPaperIds.has(paper.id)
  );

  const selectedPapers = availablePapers.filter((paper) =>
    selectedIds.includes(paper.id)
  );

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      abortRef.current?.abort();
      dialog?.close();
    };
  }, []);

  const handleSearch = async () => {
    const searchQuery = query.trim();

    if (searchQuery.length < 3 || loading) return;

    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    setHasSearched(true);
    setPapers([]);
    setSelectedIds([]);
    setExpandedId(null);

    try {
      const response = await fetch(
        `/api/papers/search?q=${encodeURIComponent(searchQuery)}`,
        {
          signal: controller.signal,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to find papers.");
      }

      setPapers(data.papers);
    } catch (error) {
      if (controller.signal.aborted) return;

      setError(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }

      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  };

  const togglePaper = (id: string) => {
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedPapers.length === availablePapers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(availablePapers.map((paper) => paper.id));
    }
  };

  const handleImport = (incomingPapers: PaperData[]) => {
    const state = useCanvasStore.getState();

    if (state.activeCanvasId !== workspaceId) {
      toast.error("The active workspace has changed.");
      onClose();
      return;
    }

    const existingIds = new Set(
      state.nodes.flatMap((node) =>
        node.data.paper ? [node.data.paper.id] : []
      )
    );

    const papersToImport = incomingPapers.filter((paper) => {
      if (existingIds.has(paper.id)) return false;

      existingIds.add(paper.id);

      return true;
    });

    if (papersToImport.length === 0) {
      toast.error("These papers are already in your workspace.");
      return;
    }

    if (state.nodes.length + papersToImport.length > 500) {
      toast.error("This workspace supports up to 500 nodes.");
      return;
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
        paper,
      },
    }));

    state.setNodes([...state.nodes, ...newNodes]);

    toast.success(
      `${newNodes.length} ${
        newNodes.length === 1 ? "paper" : "papers"
      } added to canvas`
    );

    onImported();
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="paper-discovery-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-24px)] max-w-3xl overflow-hidden rounded-2xl border border-border bg-card text-foreground shadow-xl backdrop:bg-black/35"
    >
      <div className="flex max-h-[85dvh] min-h-0 flex-col">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BookOpen size={20} />
            </div>

            <div>
              <h2
                id="paper-discovery-title"
                className="text-base font-semibold"
              >
                Add research papers
              </h2>

              <p className="mt-1 text-xs text-muted-foreground">
                Discover, upload or manually add papers to your workspace.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close paper discovery"
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
          >
            <X size={18} />
          </button>
        </header>

        <div
          role="group"
          aria-label="Paper import method"
          className="flex shrink-0 gap-1 border-b border-border px-4 pt-2 sm:px-6"
        >
          {importTabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 border-b-2 px-2 py-3 text-[11px] font-medium transition-colors sm:flex-none sm:px-4 sm:text-xs ${
                activeTab === id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon size={15} className="shrink-0" />

              {label}
            </button>
          ))}
        </div>

        {activeTab === "search" ? (
          <>
            <div className="shrink-0 border-b border-border px-4 py-4 sm:px-6">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSearch();
                }}
                className="flex items-center gap-2"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-background px-3 focus-within:border-primary">
                  <Search
                    size={16}
                    className="shrink-0 text-muted-foreground"
                  />

                  <input
                    autoFocus
                    value={query}
                    maxLength={300}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search research topics..."
                    aria-label="Search research papers"
                    className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || query.trim().length < 3}
                  className="flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading && <Loader2 size={14} className="animate-spin" />}
                  Search
                </button>
              </form>

              <p className="mt-2 text-[11px] text-muted-foreground">
                Search by paper title, keywords or research topic.
              </p>
            </div>

            {papers.length > 0 && (
              <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3 sm:px-6">
                <p className="text-xs text-muted-foreground">
                  {papers.length} papers found
                </p>

                <button
                  type="button"
                  disabled={availablePapers.length === 0}
                  onClick={handleSelectAll}
                  className="cursor-pointer text-xs font-medium text-primary hover:underline disabled:opacity-50"
                >
                  {availablePapers.length > 0 &&
                  selectedPapers.length === availablePapers.length
                    ? "Deselect all"
                    : "Select all available"}
                </button>
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 scrollbar-thin sm:px-6">
              {loading ? (
                <div
                  role="status"
                  className="flex min-h-64 flex-col items-center justify-center gap-3"
                >
                  <Loader2 size={24} className="animate-spin text-primary" />

                  <p className="text-sm text-muted-foreground">
                    Finding research papers...
                  </p>
                </div>
              ) : error ? (
                <div
                  role="alert"
                  className="flex min-h-64 flex-col items-center justify-center gap-3 text-center"
                >
                  <AlertCircle size={24} className="text-red-500" />

                  <p className="text-sm text-muted-foreground">{error}</p>

                  <button
                    type="button"
                    onClick={handleSearch}
                    className="cursor-pointer text-xs font-medium text-primary hover:underline"
                  >
                    Try again
                  </button>
                </div>
              ) : papers.length === 0 ? (
                <div className="flex min-h-64 flex-col items-center justify-center text-center">
                  <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-muted">
                    <BookOpen size={25} className="text-muted-foreground" />
                  </div>

                  <p className="text-sm font-medium">
                    {hasSearched
                      ? "No papers found"
                      : "Discover your next research paper"}
                  </p>

                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                    {hasSearched
                      ? "Try a different topic or more specific keywords."
                      : "Search academic literature and select papers to organize on your canvas."}
                  </p>

                  {!hasSearched && (
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      {[
                        "Large language models",
                        "AI agents",
                        "Retrieval augmented generation",
                      ].map((topic) => (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => setQuery(topic)}
                          className="cursor-pointer rounded-full border border-border px-3 py-1.5 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-primary"
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {papers.map((paper) => {
                    const alreadyAdded = existingPaperIds.has(paper.id);

                    const selected = selectedIds.includes(paper.id);

                    const expanded = expandedId === paper.id;

                    return (
                      <article
                        key={paper.id}
                        className={`rounded-xl border p-4 transition-colors ${
                          selected
                            ? "border-primary/40 bg-primary/5"
                            : "border-border bg-card"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={alreadyAdded || selected}
                            disabled={alreadyAdded}
                            onChange={() => togglePaper(paper.id)}
                            aria-label={`Select ${paper.title}`}
                            className="mt-1 size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed"
                          />

                          <div className="min-w-0 flex-1">
                            <h3 className="break-words text-[13px] font-semibold leading-relaxed">
                              {paper.title}
                            </h3>

                            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                              {paper.authors.slice(0, 3).join(", ") ||
                                "Unknown authors"}

                              {paper.authors.length > 3 && " et al."}

                              {" · "}

                              {paper.year || "Unknown year"}
                            </p>

                            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                              {paper.venue && <span>{paper.venue}</span>}

                              <span>
                                {paper.citations.toLocaleString()} citations
                              </span>

                              {alreadyAdded && (
                                <span className="flex items-center gap-1 text-emerald-600">
                                  <Check size={12} />
                                  In workspace
                                </span>
                              )}
                            </div>

                            <p
                              className={`mt-3 break-words text-xs leading-relaxed text-muted-foreground ${
                                expanded ? "" : "line-clamp-3"
                              }`}
                            >
                              {paper.abstract ||
                                "No abstract available for this paper."}
                            </p>

                            <div className="mt-3 flex flex-wrap items-center gap-3">
                              {paper.abstract && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedId(expanded ? null : paper.id)
                                  }
                                  className="cursor-pointer text-[11px] font-medium text-primary hover:underline"
                                >
                                  {expanded ? "Show less" : "Read abstract"}
                                </button>
                              )}

                              <a
                                href={paper.sourceUrl || paper.id}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary"
                              >
                                View source
                                <ExternalLink size={11} />
                              </a>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-4 sm:px-6">
              <div>
                <p aria-live="polite" className="text-xs font-medium">
                  {selectedPapers.length} papers selected
                </p>

                <p className="mt-1 text-[10px] text-muted-foreground">
                  Powered by OpenAlex
                </p>
              </div>

              <button
                type="button"
                disabled={selectedPapers.length === 0}
                onClick={() => handleImport(selectedPapers)}
                className="flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus size={15} />
                Add to canvas
              </button>
            </footer>
          </>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 scrollbar-thin sm:px-6">
            <PaperImportForm
              key={activeTab}
              mode={activeTab}
              onImport={(paper) => handleImport([paper])}
            />
          </div>
        )}
      </div>
    </dialog>
  );
}
