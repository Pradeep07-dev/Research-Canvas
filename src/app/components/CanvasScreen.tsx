"use client";

import { useState, useCallback, useEffect, useRef } from "react";

import dynamic from "next/dynamic";
import toast from "react-hot-toast";

import CanvasToolbar from "./CanvasToolbar";
import RightContextPanel from "./RightContextPanel";
import EmptyWorkspace from "./EmptyWorkspace";
import SaveStatusIndicator from "./SaveStatusIndicator";
import ResearchAssistant from "./ResearchAssistant";

import ConfirmDialog from "@/src/components/ui/ConfirmDialog";
import InputDialog from "@/src/components/ui/InputDialog";
import WorkspaceViewSwitcher, {
  type WorkspaceView,
} from "./WorkspaceViewSwitcher";
import ResearchTableView from "./ResearchTableView";
import ResearchListView from "./ResearchListView";
import PaperDiscoveryDialog from "./PaperDiscoveryDialog";

import { useCanvasStore } from "@/src/store/canvasStore";

import type { ResearchFlowNode } from "@/src/store/canvasStore";

import type { Edge, ReactFlowInstance } from "@xyflow/react";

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

interface WorkspaceDialogData {
  id: string;
  title: string;
}

export default function CanvasScreen() {
  const {
    rightPanelOpen,
    canvases,
    activeCanvasId,
    createCanvas,
    switchCanvas,
    deleteCanvas,
    renameCanvas,
    setRightPanel,
  } = useCanvasStore();

  const [assistantOpen, setAssistantOpen] = useState(false);

  const [flowInstance, setFlowInstance] = useState<ReactFlowInstance<
    ResearchFlowNode,
    Edge
  > | null>(null);

  const [showNewCanvasModal, setShowNewCanvasModal] = useState(false);

  const [canvasPanelOpen, setCanvasPanelOpen] = useState(false);

  const [zoom, setZoom] = useState(1);

  const [interactionMode, setInteractionMode] = useState<"select" | "pan">(
    "select"
  );

  const [isCreating, setIsCreating] = useState(false);

  const [pendingWorkspaceId, setPendingWorkspaceId] = useState<string | null>(
    null
  );

  const [workspaceToRename, setWorkspaceToRename] =
    useState<WorkspaceDialogData | null>(null);

  const [workspaceToDelete, setWorkspaceToDelete] =
    useState<WorkspaceDialogData | null>(null);

  const [activeView, setActiveView] = useState<WorkspaceView>("canvas");

  const [showPaperDiscovery, setShowPaperDiscovery] = useState(false);

  const [paperImportTab, setPaperImportTab] = useState<
    "search" | "pdf" | "manual"
  >("search");

  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const activeCanvas = canvases.find((canvas) => canvas.id === activeCanvasId);

  const hasWorkspace = Boolean(activeCanvas);

  useEffect(() => {
    if (!hasWorkspace) return;

    const url = new URL(window.location.href);

    const importMode = url.searchParams.get("import");

    if (
      importMode !== "search" &&
      importMode !== "pdf" &&
      importMode !== "manual"
    ) {
      return;
    }

    setPaperImportTab(importMode);
    setShowPaperDiscovery(true);

    url.searchParams.delete("import");

    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`
    );
  }, [hasWorkspace, activeCanvasId]);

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

  const handleToggleAssistant = () => {
    if (!hasWorkspace) return;

    if (!assistantOpen) {
      setRightPanel(false);
      setCanvasPanelOpen(false);
    }

    setAssistantOpen((previous) => !previous);
  };

  const handleCreateCanvas = async (title: string) => {
    if (isWorkspaceBusy) {
      throw new Error("Another workspace action is pending");
    }

    setIsCreating(true);

    try {
      await createCanvas(title);

      setCanvasPanelOpen(false);
      setAssistantOpen(false);

      toast.success("Workspace created");
    } catch (error) {
      console.error("Workspace creation failed:", error);

      toast.error("Unable to create workspace");

      throw error;
    } finally {
      setIsCreating(false);
    }
  };

  const handleRenameCanvas = async (title: string) => {
    if (!workspaceToRename || isWorkspaceBusy) {
      throw new Error("Unable to rename workspace");
    }

    const { id } = workspaceToRename;

    setPendingWorkspaceId(id);

    try {
      await renameCanvas(id, title);

      toast.success("Workspace renamed");
    } catch (error) {
      console.error("Workspace rename failed:", error);

      toast.error("Unable to rename workspace");

      throw error;
    } finally {
      setPendingWorkspaceId(null);
    }
  };

  const handleDeleteCanvas = async () => {
    if (!workspaceToDelete || isWorkspaceBusy) {
      throw new Error("Unable to delete workspace");
    }

    const { id } = workspaceToDelete;

    setPendingWorkspaceId(id);

    try {
      await deleteCanvas(id);

      if (id === activeCanvasId) {
        setAssistantOpen(false);
      }

      if (useCanvasStore.getState().canvases.length === 0) {
        setCanvasPanelOpen(false);
        setFlowInstance(null);
        setZoom(1);
      }

      toast.success("Workspace deleted");
    } catch (error) {
      console.error("Workspace deletion failed:", error);

      toast.error("Unable to delete workspace");

      throw error;
    } finally {
      setPendingWorkspaceId(null);
    }
  };

  const handleSwitchCanvas = (id: string) => {
    if (isWorkspaceBusy) return;

    switchCanvas(id);
    setCanvasPanelOpen(false);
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
                          setWorkspaceToRename({
                            id: canvas.id,
                            title: canvas.title,
                          })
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
                          setWorkspaceToDelete({
                            id: canvas.id,
                            title: canvas.title,
                          })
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
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              <Plus size={15} />
              New Workspace
            </button>
          </div>
        </div>
      )}

      <div className="@container relative z-20 shrink-0">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b border-border bg-card px-3 py-2.5 sm:px-5 @min-[920px]:h-16 @min-[920px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @min-[920px]:py-0">
          <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-3">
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

          {hasWorkspace && (
            <div className="col-span-2 row-start-2 flex w-full justify-center @min-[920px]:col-span-1 @min-[920px]:col-start-2 @min-[920px]:row-start-1">
              <WorkspaceViewSwitcher
                value={activeView}
                onChange={(view) => {
                  setRightPanel(false);
                  setActiveView(view);
                }}
              />
            </div>
          )}

          <div className="col-start-2 row-start-1 flex shrink-0 items-center justify-end gap-2 justify-self-end @min-[920px]:col-start-3">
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
              onClick={() => {
                setPaperImportTab("search");
                setShowPaperDiscovery(true);
              }}
              title="Add research papers"
              aria-label="Add research papers"
              className="flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
            >
              <Plus size={16} />

              <span className="hidden @min-[920px]:inline">Add Papers</span>
            </button>

            <button
              type="button"
              disabled={!hasWorkspace}
              aria-expanded={assistantOpen}
              onClick={handleToggleAssistant}
              className={`flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-[13px] ${
                assistantOpen
                  ? "bg-primary text-primary-foreground"
                  : "bg-primary/10 text-primary hover:bg-primary/15"
              }`}
            >
              <Sparkles size={16} />
              Ask AI
            </button>
          </div>
        </header>
      </div>

      <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
        <div
          ref={canvasContainerRef}
          className="research-canvas-viewport relative min-h-0 min-w-0 flex-1 overflow-hidden"
        >
          {!hasWorkspace ? (
            <EmptyWorkspace onCreate={() => setShowNewCanvasModal(true)} />
          ) : (
            <>
              <div
                className={
                  activeView === "canvas" ? "absolute inset-0" : "hidden"
                }
              >
                <CanvasFlow
                  onFlowReady={setFlowInstance}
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
              </div>

              {activeView === "table" && (
                <ResearchTableView key={activeCanvasId} />
              )}

              {activeView === "list" && (
                <ResearchListView key={activeCanvasId} />
              )}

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
                  md:top-3 md:h-auto md:max-h-none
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
            </>
          )}
        </div>

        {activeCanvas && (
          <aside
            aria-label="Research assistant"
            aria-hidden={!assistantOpen}
            inert={!assistantOpen}
            className={`
              absolute inset-0 z-40 min-h-0
              min-w-0 overflow-hidden bg-card
              lg:relative lg:inset-auto lg:z-auto
              lg:shrink-0 lg:border-l lg:border-border
              lg:w-[340px] xl:w-[380px] 2xl:w-[420px]
              ${assistantOpen ? "flex flex-col" : "hidden"}
            `}
          >
            <ResearchAssistant
              key={activeCanvas.id}
              workspaceId={activeCanvas.id}
              workspaceTitle={activeCanvas.title}
              onClose={() => setAssistantOpen(false)}
            />
          </aside>
        )}
      </div>

      <InputDialog
        open={showNewCanvasModal}
        title="Create workspace"
        description="Create a workspace to organize your research, connect ideas and explore new topics."
        label="Workspace name"
        placeholder="e.g. LLM Research"
        confirmLabel="Create workspace"
        maxLength={100}
        onClose={() => setShowNewCanvasModal(false)}
        onConfirm={handleCreateCanvas}
      />

      <InputDialog
        open={workspaceToRename !== null}
        title="Rename workspace"
        description="Give your research workspace a new name."
        label="Workspace name"
        initialValue={workspaceToRename?.title ?? ""}
        placeholder="Enter workspace name"
        confirmLabel="Save changes"
        maxLength={100}
        onClose={() => setWorkspaceToRename(null)}
        onConfirm={handleRenameCanvas}
      />

      {showPaperDiscovery && activeCanvas && (
        <PaperDiscoveryDialog
          key={activeCanvas.id}
          workspaceId={activeCanvas.id}
          initialTab={paperImportTab}
          onClose={() => setShowPaperDiscovery(false)}
          onImported={() => {
            setActiveView("canvas");

            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                flowInstance?.fitView({
                  padding: 0.15,
                  duration: 400,
                  maxZoom: 1,
                });
              });
            });
          }}
        />
      )}

      <ConfirmDialog
        open={workspaceToDelete !== null}
        title="Delete workspace?"
        description={`Are you sure you want to delete "${
          workspaceToDelete?.title ?? ""
        }"? All research nodes and connections in this workspace will be permanently deleted.`}
        confirmLabel="Delete workspace"
        variant="danger"
        onClose={() => setWorkspaceToDelete(null)}
        onConfirm={handleDeleteCanvas}
      />
    </div>
  );
}
