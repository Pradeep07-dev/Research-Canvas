"use client";

import { useEffect, useRef, useState } from "react";

import {
  Table2,
  FileText,
  Sparkles,
  Search,
  Loader2,
  AlertCircle,
  Lightbulb,
  Square,
  Check,
  Info,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  useCanvasStore,
  type PaperData,
  type ResearchFlowNode,
} from "@/src/store/canvasStore";

import {
  comparePapers,
  comparisonFields,
  getEvidenceLabel,
  MAX_COMPARISON_PAPERS,
  type PaperComparison,
} from "@/src/lib/ai/comparePapers";

interface ComparisonResult {
  papers: PaperData[];
  nodeIds: string[];
  analysis: PaperComparison;
}

export default function ResearchTableView() {
  const nodes = useCanvasStore((state) => state.nodes);

  const activeCanvasId = useCanvasStore((state) => state.activeCanvasId);

  const abortRef = useRef<AbortController | null>(null);

  const [query, setQuery] = useState("");

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [result, setResult] = useState<ComparisonResult | null>(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [insightSaved, setInsightSaved] = useState(false);

  const paperNodes = nodes.filter(
    (
      node
    ): node is ResearchFlowNode & {
      data: { paper: PaperData };
    } => node.data.type === "paper" && Boolean(node.data.paper)
  );

  const selectedNodes = paperNodes.filter((node) =>
    selectedIds.includes(node.id)
  );

  const selectedPapers = selectedNodes.map((node) => node.data.paper);

  const filteredNodes = paperNodes.filter(({ data: { paper } }) =>
    [paper.title, ...paper.authors, ...paper.tags, paper.year]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  const hasChangedSelection =
    result !== null &&
    (result.nodeIds.length !== selectedNodes.length ||
      result.nodeIds.some(
        (id) => !selectedNodes.some((node) => node.id === id)
      ));

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const togglePaper = (id: string) => {
    if (loading) return;

    if (selectedIds.includes(id)) {
      setSelectedIds((previous) => previous.filter((item) => item !== id));

      return;
    }

    if (selectedNodes.length >= MAX_COMPARISON_PAPERS) {
      toast.error("You can compare up to 4 papers.");

      return;
    }

    setSelectedIds((previous) => [...previous, id]);
  };

  const handleAnalyze = async () => {
    if (selectedPapers.length < 2 || abortRef.current) {
      return;
    }

    if (
      new Set(selectedPapers.map((paper) => paper.id)).size !==
      selectedPapers.length
    ) {
      toast.error("Please select different research papers.");

      return;
    }

    const controller = new AbortController();

    abortRef.current = controller;

    setLoading(true);
    setError(null);
    setResult(null);
    setInsightSaved(false);

    try {
      const analysis = await comparePapers(selectedPapers, controller.signal);

      if (controller.signal.aborted) return;

      setResult({
        papers: selectedPapers,
        nodeIds: selectedNodes.map((node) => node.id),
        analysis,
      });
    } catch (error) {
      if (controller.signal.aborted) return;

      setError(
        error instanceof Error ? error.message : "Unable to compare papers."
      );
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;

        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
  };

  const handleSaveInsight = () => {
    if (!result || insightSaved) return;

    const state = useCanvasStore.getState();

    if (state.activeCanvasId !== activeCanvasId) {
      toast.error("The active workspace has changed.");

      return;
    }

    if (state.nodes.length >= 500) {
      toast.error("This workspace supports up to 500 nodes.");

      return;
    }

    const sourceIds = result.nodeIds.filter((id) =>
      state.nodes.some((node) => node.id === id && node.data.type === "paper")
    );

    if (sourceIds.length !== result.nodeIds.length) {
      toast.error(
        "Some source papers have been removed. Analyze the papers again."
      );

      return;
    }

    const id = crypto.randomUUID();

    const startX =
      state.nodes.length > 0
        ? Math.max(
            ...state.nodes.map(
              (node) => node.position.x + (node.measured?.width ?? 300)
            )
          ) + 100
        : 100;

    const insightNode: ResearchFlowNode = {
      id,
      type: "researchNode",
      position: {
        x: startX,
        y: 100,
      },
      data: {
        type: "insight",
        insight: {
          id,
          content: result.analysis.synthesis,
          sourceIds,
          type: "synthesis",
          confidence: 0,
        },
      },
    };

    state.addNode(insightNode);

    setInsightSaved(true);

    toast.success("Research synthesis added to canvas");
  };

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-background">
      <header className="shrink-0 border-b border-border bg-card px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Table2 size={20} />
            </div>

            <div>
              <h2 className="text-sm font-semibold">Paper comparison</h2>

              <p className="mt-1 text-xs text-muted-foreground">
                Extract and compare findings across your research papers.
              </p>
            </div>
          </div>

          {loading ? (
            <button
              type="button"
              onClick={handleStop}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-xs font-medium hover:bg-muted"
            >
              <Square size={13} />
              Stop analysis
            </button>
          ) : (
            <button
              type="button"
              disabled={selectedPapers.length < 2}
              onClick={handleAnalyze}
              className="flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkles size={15} />

              {result ? "Analyze again" : "Analyze papers"}
            </button>
          )}
        </div>
      </header>

      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 scrollbar-thin sm:p-6">
        <div className="mx-auto max-w-6xl space-y-5">
          <div className="rounded-xl border border-border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div>
                <h3 className="text-xs font-semibold">
                  Select research papers
                </h3>

                <p className="mt-1 text-[11px] text-muted-foreground">
                  {selectedPapers.length} of {MAX_COMPARISON_PAPERS} selected
                </p>
              </div>

              <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-background px-3">
                <Search size={14} className="shrink-0 text-muted-foreground" />

                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Find papers..."
                  aria-label="Find papers to compare"
                  className="h-9 w-full min-w-0 bg-transparent text-xs outline-none sm:w-44"
                />
              </div>
            </div>

            {paperNodes.length === 0 ? (
              <div className="flex min-h-40 flex-col items-center justify-center gap-2 px-4 text-center">
                <FileText size={25} className="text-muted-foreground" />

                <p className="text-xs font-medium">No research papers yet</p>

                <p className="max-w-xs text-[11px] text-muted-foreground">
                  Add papers to your workspace using academic search, PDF upload
                  or manual entry.
                </p>
              </div>
            ) : filteredNodes.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No matching papers.
              </div>
            ) : (
              <div className="max-h-64 divide-y divide-border overflow-y-auto scrollbar-thin">
                {filteredNodes.map((node) => {
                  const paper = node.data.paper;

                  const selected = selectedIds.includes(node.id);

                  return (
                    <label
                      key={node.id}
                      className={`flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors ${
                        selected ? "bg-primary/5" : "hover:bg-muted/30"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={loading}
                        onChange={() => togglePaper(node.id)}
                        className="mt-1 size-4 shrink-0 cursor-pointer accent-primary"
                      />

                      <FileText
                        size={17}
                        className="mt-0.5 shrink-0 text-primary"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="break-words text-xs font-medium leading-relaxed">
                          {paper.title}
                        </p>

                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {paper.authors.slice(0, 2).join(", ") ||
                            "Unknown authors"}

                          {paper.authors.length > 2 && " et al."}

                          {" · "}

                          {paper.year || "Unknown year"}
                        </p>

                        <span className="mt-2 inline-block rounded-md bg-muted px-2 py-1 text-[10px] text-muted-foreground">
                          {getEvidenceLabel(paper)}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-4 text-xs text-red-600"
            >
              <AlertCircle size={17} className="shrink-0" />

              {error}
            </div>
          )}

          {loading ? (
            <div
              role="status"
              className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-border bg-card px-4 text-center"
            >
              <Loader2 size={28} className="animate-spin text-primary" />

              <p className="mt-4 text-sm font-medium">
                Analyzing research papers...
              </p>

              <p className="mt-2 max-w-sm text-xs leading-relaxed text-muted-foreground">
                Extracting research objectives, methodologies, findings and
                supporting evidence from the available text.
              </p>
            </div>
          ) : result ? (
            <>
              {hasChangedSelection && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-700">
                  <Info size={15} className="shrink-0" />
                  Your selection has changed. Analyze again to update the
                  comparison.
                </div>
              )}

              <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
                <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
                  <h3 className="text-xs font-semibold">Comparison results</h3>

                  <span className="text-[11px] text-muted-foreground">
                    {result.papers.length} papers
                  </span>
                </div>

                <div className="overflow-x-auto scrollbar-thin">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-muted/40">
                        <th className="sticky left-0 z-10 min-w-36 border-b border-r border-border bg-muted px-4 py-4 text-xs font-semibold">
                          Research field
                        </th>

                        {result.papers.map((paper) => (
                          <th
                            key={paper.id}
                            className="min-w-64 max-w-80 border-b border-r border-border px-4 py-4 align-top last:border-r-0"
                          >
                            <p className="break-words text-xs font-semibold leading-relaxed">
                              {paper.title}
                            </p>

                            <p className="mt-2 text-[11px] font-normal text-muted-foreground">
                              {paper.year || "Unknown year"}

                              {" · "}

                              {getEvidenceLabel(paper)}
                            </p>
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {comparisonFields.map((field) => (
                        <tr key={field.key}>
                          <th className="sticky left-0 z-10 border-b border-r border-border bg-card px-4 py-4 align-top text-xs font-medium">
                            {field.label}
                          </th>

                          {result.papers.map((paper) => {
                            const analysis = result.analysis.papers.find(
                              (item) => item.paperId === paper.id
                            );

                            const value =
                              analysis?.[field.key] || "Not reported";

                            const missing =
                              value.trim().toLowerCase() === "not reported";

                            return (
                              <td
                                key={paper.id}
                                className={`min-w-64 max-w-80 whitespace-pre-wrap break-words border-b border-r border-border px-4 py-4 align-top text-xs leading-relaxed last:border-r-0 ${
                                  missing
                                    ? "italic text-muted-foreground"
                                    : "text-foreground"
                                }`}
                              >
                                {value}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-start gap-2 px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">
                  <Info size={14} className="shrink-0" />
                  AI-generated extraction based on available abstracts and PDF
                  excerpts. Verify findings against the original publications.
                </div>
              </div>

              <div className="rounded-xl border border-primary/20 bg-card p-4 sm:p-5">
                <div className="flex items-center gap-2">
                  <Sparkles size={17} className="text-primary" />

                  <h3 className="text-sm font-semibold">Research synthesis</h3>
                </div>

                <p className="mt-4 whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground">
                  {result.analysis.synthesis}
                </p>

                <div className="mt-5 flex justify-end border-t border-border pt-4">
                  <button
                    type="button"
                    disabled={insightSaved || hasChangedSelection}
                    onClick={handleSaveInsight}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {insightSaved ? (
                      <Check size={15} />
                    ) : (
                      <Lightbulb size={15} />
                    )}

                    {insightSaved ? "Saved to canvas" : "Save as insight"}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-5 text-center">
              <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Sparkles size={23} />
              </div>

              <h3 className="mt-4 text-sm font-medium">
                Compare your research
              </h3>

              <p className="mt-2 max-w-sm text-xs leading-relaxed text-muted-foreground">
                Select between two and four papers and let AI extract their
                research objectives, methodologies, findings and limitations.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
