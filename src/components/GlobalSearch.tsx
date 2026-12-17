"use client";

import { useState, useRef, useMemo, useEffect } from "react";

import {
  Search,
  FileText,
  Lightbulb,
  HelpCircle,
  StickyNote,
  Layers,
  X,
  ArrowRight,
} from "lucide-react";

import { useRouter } from "next/navigation";

import { useCanvasStore, type ResearchFlowNode } from "@/src/store/canvasStore";

import { getNodeColors } from "@/src/lib/nodeColors";

import {
  getNodeTitle,
  getNodeSubtitle,
  getNodeSearchText,
} from "@/src/lib/researchNodes";

interface SearchResult {
  node: ResearchFlowNode;
  canvasId: string;
  canvasTitle: string;
  searchText: string;
}

interface GlobalSearchProps {
  open: boolean;
  onClose: () => void;
}

const typeIcons = {
  paper: FileText,
  insight: Lightbulb,
  question: HelpCircle,
  note: StickyNote,
  cluster: Layers,
};

export default function GlobalSearch({ open, onClose }: GlobalSearchProps) {
  const router = useRouter();

  const canvases = useCanvasStore((state) => state.canvases);

  const activeCanvasId = useCanvasStore((state) => state.activeCanvasId);

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);

  const resultsRef = useRef<HTMLDivElement>(null);

  const allResults = useMemo<SearchResult[]>(() => {
    const orderedCanvases = [
      ...canvases.filter((canvas) => canvas.id === activeCanvasId),
      ...canvases.filter((canvas) => canvas.id !== activeCanvasId),
    ];

    return orderedCanvases.flatMap((canvas) =>
      canvas.nodes.map((node) => ({
        node,
        canvasId: canvas.id,
        canvasTitle: canvas.title,
        searchText: [getNodeSearchText(node), canvas.title]
          .join(" ")
          .toLowerCase(),
      }))
    );
  }, [canvases, activeCanvasId]);

  const results = useMemo(() => {
    const searchQuery = query.trim().toLowerCase();

    if (!searchQuery) {
      return allResults.slice(0, 6);
    }

    const terms = searchQuery.split(/\s+/);

    return allResults
      .filter((result) =>
        terms.every((term) => result.searchText.includes(term))
      )
      .slice(0, 12);
  }, [query, allResults]);

  useEffect(() => {
    if (!open) return;

    const timeout = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);

    return () => clearTimeout(timeout);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const activeResult = resultsRef.current?.children[activeIndex];

    activeResult?.scrollIntoView({
      block: "nearest",
    });
  }, [activeIndex, open]);

  const resetSearchState = () => {
    setQuery("");
    setActiveIndex(0);
  };

  const closeSearch = () => {
    resetSearchState();
    onClose();
  };

  const handleSelect = (result: SearchResult) => {
    const { activeCanvasId, switchCanvas, selectNode } =
      useCanvasStore.getState();

    if (result.canvasId !== activeCanvasId) {
      switchCanvas(result.canvasId);
    }

    selectNode(result.node.id);

    closeSearch();

    router.push("/");
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeSearch();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();

      setActiveIndex((previous) =>
        Math.min(previous + 1, Math.max(0, results.length - 1))
      );

      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();

      setActiveIndex((previous) => Math.max(previous - 1, 0));

      return;
    }

    if (event.key === "Enter" && results[activeIndex]) {
      event.preventDefault();

      handleSelect(results[activeIndex]);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[8dvh] sm:pt-[15dvh]"
      onClick={closeSearch}
    >
      <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search research"
        className="relative flex max-h-[80dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-panel animate-fade-in"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3.5">
          <Search size={17} className="shrink-0 text-muted-foreground" />

          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search your research..."
            aria-label="Search research items"
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                resetSearchState();
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="cursor-pointer text-muted-foreground hover:text-foreground"
            >
              <X size={15} />
            </button>
          )}

          <button
            type="button"
            onClick={closeSearch}
            aria-label="Close search"
            className="cursor-pointer rounded-md border border-border bg-muted px-2 py-1 text-[10px] text-muted-foreground"
          >
            <span className="hidden sm:inline">Esc</span>

            <X size={13} className="sm:hidden" />
          </button>
        </div>

        <div className="shrink-0 px-4 pb-1 pt-3">
          <p className="text-[11px] font-medium text-muted-foreground">
            {query.trim() ? "Search results" : "Research items"}
          </p>
        </div>

        <div
          ref={resultsRef}
          className="min-h-0 max-h-[420px] flex-1 overflow-y-auto overscroll-contain scrollbar-thin px-2 pb-2"
        >
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <Search
                size={24}
                className="mx-auto mb-3 text-muted-foreground"
              />

              <p className="text-sm font-medium text-foreground">
                No research items found
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Try a different title, author or keyword.
              </p>
            </div>
          ) : (
            results.map((result, index) => {
              const { node } = result;

              const Icon = typeIcons[node.data.type] || FileText;

              const colors = getNodeColors(node.data);

              const isActive = index === activeIndex;

              return (
                <button
                  key={`${result.canvasId}-${node.id}`}
                  type="button"
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => handleSelect(result)}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors ${
                    isActive ? "bg-primary/5" : "hover:bg-muted"
                  }`}
                >
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                    style={{
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.accent,
                    }}
                  >
                    <Icon size={16} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {getNodeTitle(node)}
                    </p>

                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {getNodeSubtitle(node)}
                      {" · "}
                      {result.canvasTitle}
                    </p>
                  </div>

                  <ArrowRight
                    size={14}
                    className={`shrink-0 text-muted-foreground ${
                      isActive ? "opacity-100" : "opacity-0"
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between border-t border-border px-4 py-2.5">
          <div className="hidden items-center gap-3 text-[10px] text-muted-foreground sm:flex">
            <span>↑ ↓ Navigate</span>
            <span>↵ Open</span>
          </div>

          <span className="text-[10px] text-muted-foreground">
            {results.length} {results.length === 1 ? "result" : "results"}
          </span>
        </div>
      </div>
    </div>
  );
}
