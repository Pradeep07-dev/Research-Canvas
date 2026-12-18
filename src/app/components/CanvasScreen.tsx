"use client";

import { useState, useCallback, useEffect, useRef } from "react";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

import CanvasToolbar from "./CanvasToolbar";
import RightContextPanel from "./RightContextPanel";
import EmptyWorkspace from "./EmptyWorkspace";

import { useCanvasStore } from "@/src/store/canvasStore";

import type { ResearchFlowNode } from "@/src/store/canvasStore";
import type { Edge, ReactFlowInstance } from "@xyflow/react";

import SaveStatusIndicator from "./SaveStatusIndicator";

import {
  Network,
  Plus,
  Trash2,
  X,
  ChevronDown,
  Search,
  Sparkles,
  Pencil,
  Loader2,
} from "lucide-react";

const CanvasFlow = dynamic(() => import("./CanvasFlow"), { ssr: false });

export default function CanvasScreen() {
  const {
    rightPanelOpen,
    canvases,
    activeCanvasId,
    createCanvas,
    switchCanvas,
    deleteCanvas,
    renameCanvas,
  } = useCanvasStore();

  const [aiBarOpen, setAiBarOpen] = useState(false);

  const [flowInstance, setFlowInstance] = useState<ReactFlowInstance<
    ResearchFlowNode,
    Edge
  > | null>(null);

  const [showNewCanvasModal, setShowNewCanvasModal] = useState(false);

  const [newCanvasTitle, setNewCanvasTitle] = useState("");

  const [canvasPanelOpen, setCanvasPanelOpen] = useState(false);

  const [zoom, setZoom] = useState(1);

  const [interactionMode, setInteractionMode] = useState<"select" | "pan">(
    "select"
  );

  const [isCreating, setIsCreating] = useState(false);

  const [pendingWorkspaceId, setPendingWorkspaceId] = useState<string | null>(
    null
  );

  const router = useRouter();

  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const activeCanvas = canvases.find((canvas) => canvas.id === activeCanvasId);

  const hasWorkspace = Boolean(activeCanvas);

  const isWorkspaceBusy = isCreating || pendingWorkspaceId !== null;

  const handleZoomIn = useCallback(() => {
    flowInstance?.zoomIn({ duration: 300 });
  }, [flowInstance]);

  const handleZoomOut = useCallback(() => {
    flowInstance?.zoomOut({ duration: 300 });
  }, [flowInstance]);

  const handleFitView = useCallback(() => {
    flowInstance?.fitView({
      padding: 0.15,
      duration: 400,
    });
  }, [flowInstance]);

  const handlePaneClick = useCallback(() => {
    setAiBarOpen(false);
  }, []);

  useEffect(() => {
    const container = canvasContainerRef.current;

    if (!container || !flowInstance) return;

    let resizeTimer: ReturnType<typeof setTimeout>;

    let previousWidth = container.clientWidth;
    let previousHeight = container.clientHeight;

    const observer = new ResizeObserver(() => {
      const width = container.clientWidth;
      const height = container.clientHeight;

      if (!width || !height) return;

      if (width === previousWidth && height === previousHeight) {
        return;
      }

      previousWidth = width;
      previousHeight = height;

      clearTimeout(resizeTimer);

      resizeTimer = setTimeout(() => {
        void flowInstance.fitView({
          padding: 0.15,
          duration: 0,
          minZoom: 0.1,
          maxZoom: 1.2,
        });
      }, 250);
    });

    observer.observe(container);

    return () => {
      observer.disconnect();
      clearTimeout(resizeTimer);
    };
  }, [flowInstance, hasWorkspace]);

  const handleAskAI = useCallback(
    (question: string) => {
      setAiBarOpen(false);

      const encoded = encodeURIComponent(question);

      router.push(`/ai-workspace?q=${encoded}`);
    },
    [router]
  );

  const handleCreateCanvas = async () => {
    if (isWorkspaceBusy) return;

    const title = newCanvasTitle.trim() || "Untitled workspace";

    setIsCreating(true);

    try {
      await createCanvas(title);

      setNewCanvasTitle("");
      setShowNewCanvasModal(false);
      setCanvasPanelOpen(false);
      setAiBarOpen(false);

      toast.success("Workspace created");
    } catch (error) {
      console.error("Workspace creation failed:", error);

      toast.error("Unable to create workspace");
    } finally {
      setIsCreating(false);
    }
  };

  const handleRenameCanvas = async (id: string, currentTitle: string) => {
    if (isWorkspaceBusy) return;

    const title = window.prompt("Rename workspace", currentTitle);

    if (!title?.trim()) return;

    const trimmedTitle = title.trim();

    if (trimmedTitle === currentTitle) return;

    if (trimmedTitle.length > 100) {
      toast.error("Workspace title must not exceed 100 characters");

      return;
    }

    setPendingWorkspaceId(id);

    try {
      await renameCanvas(id, trimmedTitle);

      toast.success("Workspace renamed");
    } catch (error) {
      console.error("Workspace rename failed:", error);

      toast.error("Unable to rename workspace");
    } finally {
      setPendingWorkspaceId(null);
    }
  };

  const handleDeleteCanvas = async (id: string, title: string) => {
    if (isWorkspaceBusy) return;

    const confirmed = window.confirm(
      `Delete "${title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setPendingWorkspaceId(id);

    try {
      await deleteCanvas(id);

      setAiBarOpen(false);

      if (useCanvasStore.getState().canvases.length === 0) {
        setCanvasPanelOpen(false);
        setFlowInstance(null);
        setZoom(1);
      }

      toast.success("Workspace deleted");
    } catch (error) {
      console.error("Workspace deletion failed:", error);

      toast.error("Unable to delete workspace");
    } finally {
      setPendingWorkspaceId(null);
    }
  };

  const handleSwitchCanvas = (id: string) => {
    if (isWorkspaceBusy) return;

    switchCanvas(id);

    setCanvasPanelOpen(false);
    setAiBarOpen(false);
  };

  const handleCloseCreateModal = () => {
    if (isCreating) return;

    setShowNewCanvasModal(false);
    setNewCanvasTitle("");
  };

  return (
    <div className="relative flex h-full w-full min-h-0 min-w-0 flex-col overflow-hidden">
      {canvasPanelOpen && (
        <div className="absolute left-0 top-0 z-40 flex h-full w-72 max-w-[85%] flex-col border-r border-border bg-card shadow-panel animate-fade-in">
          <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
            <span className="text-[13px] font-semibold text-foreground">
              Research Workspaces
            </span>

            <button
              type="button"
              aria-label="Close workspace panel"
              onClick={() => setCanvasPanelOpen(false)}
              className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-muted"
            >
              <X size={16} />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin py-2">
            {canvases.length === 0 && (
              <div className="px-4 py-8 text-center">
                <Network
                  size={24}
                  className="mx-auto mb-3 text-muted-foreground"
                />

                <p className="text-xs font-medium text-foreground">
                  No workspaces yet
                </p>

                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Create your first research workspace.
                </p>
              </div>
            )}

            {canvases.map((canvas) => {
              const isActive = canvas.id === activeCanvasId;

              const isPending = pendingWorkspaceId === canvas.id;

              return (
                <div
                  key={canvas.id}
                  className={`group mx-2 flex items-center gap-1 rounded-lg px-2 transition-colors ${
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  <button
                    type="button"
                    disabled={isWorkspaceBusy}
                    onClick={() => handleSwitchCanvas(canvas.id)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-2.5 text-left disabled:cursor-not-allowed"
                  >
                    <Network size={14} className="shrink-0" />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-medium">
                        {canvas.title}
                      </p>

                      <p className="truncate text-[10px] text-muted-foreground">
                        {canvas.nodes.length} nodes
                        {" · "}
                        {canvas.lastAccessed}
                      </p>
                    </div>
                  </button>

                  {isPending ? (
                    <Loader2
                      size={15}
                      className="mr-1 shrink-0 animate-spin text-primary"
                    />
                  ) : (
                    <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                      <button
                        type="button"
                        title="Rename workspace"
                        aria-label={`Rename ${canvas.title}`}
                        disabled={isWorkspaceBusy}
                        onClick={() =>
                          void handleRenameCanvas(canvas.id, canvas.title)
                        }
                        className="flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-card hover:text-foreground disabled:opacity-50"
                      >
                        <Pencil size={13} />
                      </button>

                      <button
                        type="button"
                        title="Delete workspace"
                        aria-label={`Delete ${canvas.title}`}
                        disabled={isWorkspaceBusy}
                        onClick={() =>
                          void handleDeleteCanvas(canvas.id, canvas.title)
                        }
                        className="flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="shrink-0 border-t border-border p-3">
            <button
              type="button"
              disabled={isWorkspaceBusy}
              onClick={() => setShowNewCanvasModal(true)}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-[12px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              <Plus size={15} />
              New Workspace
            </button>
          </div>
        </div>
      )}

      <header className="relative z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setCanvasPanelOpen((previous) => !previous)}
              aria-expanded={canvasPanelOpen}
              className="flex max-w-full cursor-pointer items-center gap-1.5 text-left"
            >
              <span className="truncate text-sm font-semibold text-foreground sm:text-[15px]">
                {activeCanvas?.title || "Research Canvas"}
              </span>

              <ChevronDown
                size={14}
                className="shrink-0 text-muted-foreground"
              />
            </button>

            <div className="mt-0.5">
              {hasWorkspace ? (
                <SaveStatusIndicator />
              ) : (
                <p className="truncate text-[11px] text-muted-foreground">
                  Research workspace
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            title="Search"
            aria-label="Search"
            onClick={() => {
              document.dispatchEvent(
                new KeyboardEvent("keydown", {
                  key: "k",
                  metaKey: true,
                  bubbles: true,
                })
              );
            }}
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Search size={19} />
          </button>

          <button
            type="button"
            disabled={!hasWorkspace}
            onClick={() => setAiBarOpen((previous) => !previous)}
            className="flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-primary/10 px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/15 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-[13px]"
          >
            <Sparkles size={16} />
            Ask AI
          </button>
        </div>
      </header>

      <div ref={canvasContainerRef} className="relative min-h-0 min-w-0 flex-1">
        {!hasWorkspace ? (
          <EmptyWorkspace onCreate={() => setShowNewCanvasModal(true)} />
        ) : (
          <>
            <CanvasFlow
              onFlowReady={setFlowInstance}
              onPaneClick={handlePaneClick}
              onZoomChange={setZoom}
              interactionMode={interactionMode}
            />

            <CanvasToolbar
              onZoomIn={handleZoomIn}
              onZoomOut={handleZoomOut}
              onFitView={handleFitView}
              zoom={zoom}
              interactionMode={interactionMode}
              onInteractionModeChange={setInteractionMode}
            />
          </>
        )}
      </div>

      {hasWorkspace && (
        <aside
          aria-label="Research details"
          inert={!rightPanelOpen}
          className={`
            absolute inset-x-0 bottom-0 z-30
            h-[60%] max-h-[520px] overflow-hidden
            rounded-t-2xl border border-border
            bg-card shadow-lg
            transition-transform duration-300 ease-in-out
            md:inset-x-auto md:bottom-3 md:right-3
            md:top-[76px] md:h-auto md:max-h-none
            md:w-[340px] md:rounded-xl lg:w-[360px]
            ${
              rightPanelOpen
                ? "translate-y-0 md:translate-x-0"
                : "translate-y-[calc(100%+12px)] pointer-events-none md:translate-y-0 md:translate-x-[calc(100%+12px)]"
            }
          `}
        >
          <RightContextPanel />
        </aside>
      )}

      {aiBarOpen && hasWorkspace && (
        <div
          className="absolute inset-0 z-40 flex items-end justify-center px-4 pb-8"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setAiBarOpen(false);
            }
          }}
        >
          <div
            className="w-full max-w-xl animate-slide-up"
            onClick={(event) => event.stopPropagation()}
          >
            <AIActionBar
              onClose={() => setAiBarOpen(false)}
              onAskAI={handleAskAI}
            />
          </div>
        </div>
      )}

      {showNewCanvasModal && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/30 px-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              handleCloseCreateModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-workspace-title"
            className="w-full max-w-sm rounded-xl border border-border bg-card p-5 shadow-panel animate-fade-in"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3
                id="create-workspace-title"
                className="text-sm font-semibold text-foreground"
              >
                Create New Workspace
              </h3>

              <button
                type="button"
                disabled={isCreating}
                onClick={handleCloseCreateModal}
                aria-label="Close dialog"
                className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-muted disabled:opacity-50"
              >
                <X size={16} />
              </button>
            </div>

            <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
              Give your workspace a name to start organizing your research.
            </p>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleCreateCanvas();
              }}
            >
              <label
                htmlFor="workspace-title"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Workspace name
              </label>

              <input
                id="workspace-title"
                autoFocus
                value={newCanvasTitle}
                disabled={isCreating}
                maxLength={100}
                onChange={(event) => setNewCanvasTitle(event.target.value)}
                placeholder="e.g. LLM Research"
                className="mb-4 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/10 disabled:opacity-60"
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    handleCloseCreateModal();
                  }
                }}
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={isCreating}
                  onClick={handleCloseCreateModal}
                  className="flex-1 cursor-pointer rounded-lg border border-border py-2.5 text-[13px] text-muted-foreground transition-colors hover:bg-muted disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isWorkspaceBusy}
                  className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isCreating ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create workspace"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function AIActionBar({
  onClose,
  onAskAI,
}: {
  onClose: () => void;
  onAskAI: (query: string) => void;
}) {
  const [query, setQuery] = useState("");

  const suggestions = [
    "Summarize common findings across selected papers",
    "What contradicts this cluster?",
    "Identify missing research directions",
    "Explain the relationship between these concepts",
  ];

  const handleSubmit = () => {
    const trimmedQuery = query.trim();

    if (trimmedQuery) {
      onAskAI(trimmedQuery);
    }
  };

  return (
    <div className="glass-toolbar rounded-xl px-4 py-3 shadow-toolbar">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/20">
          <div className="size-2 rounded-full bg-primary" />
        </div>

        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Ask AI about the canvas..."
          className="min-w-0 flex-1 bg-transparent text-[14px] text-foreground outline-none placeholder:text-muted-foreground"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              onClose();
            }

            if (event.key === "Enter") {
              handleSubmit();
            }
          }}
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close AI action bar"
          className="cursor-pointer rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
        >
          esc
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {suggestions.map((suggestion, index) => (
          <button
            type="button"
            key={`ai-suggestion-${index}`}
            onClick={() => onAskAI(suggestion)}
            className="tag-chip cursor-pointer bg-muted text-[11px] text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
