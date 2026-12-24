"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  Plus,
  Search,
  Upload,
  BookOpen,
  Network,
  Lightbulb,
  Library,
  ArrowRight,
  Sparkles,
  Loader2,
  Layers,
  ChevronDown,
} from "lucide-react";

import toast from "react-hot-toast";

import { useCanvasStore, type CanvasSession } from "@/src/store/canvasStore";

import {
  createExampleGraph,
  EXAMPLE_WORKSPACE_TITLE,
} from "@/src/data/exampleWorkspace";

import { collectLibraryPapers } from "@/src/lib/paperLibrary";

import InputDialog from "@/src/components/ui/InputDialog";
import ConfirmDialog from "@/src/components/ui/ConfirmDialog";

import SessionCard from "./SessionCard";

type SortOption = "recent" | "papers" | "insights" | "created";

type QuickAction = "search" | "pdf";

export default function ResearchSessionsScreen() {
  const router = useRouter();

  const canvases = useCanvasStore((state) => state.canvases);

  const createCanvas = useCanvasStore((state) => state.createCanvas);

  const switchCanvas = useCanvasStore((state) => state.switchCanvas);

  const renameCanvas = useCanvasStore((state) => state.renameCanvas);

  const deleteCanvas = useCanvasStore((state) => state.deleteCanvas);

  const [query, setQuery] = useState("");

  const [sortBy, setSortBy] = useState<SortOption>("recent");

  const [showCreateDialog, setShowCreateDialog] = useState(false);

  const [pendingAction, setPendingAction] = useState<QuickAction | null>(null);

  const [workspaceToRename, setWorkspaceToRename] =
    useState<CanvasSession | null>(null);

  const [workspaceToDelete, setWorkspaceToDelete] =
    useState<CanvasSession | null>(null);

  const [creatingExample, setCreatingExample] = useState(false);

  const totalPapers = collectLibraryPapers(canvases).length;

  const totalInsights = canvases.reduce(
    (total, canvas) =>
      total +
      canvas.nodes.filter((node) => node.data.type === "insight").length,
    0
  );

  const existingExample = canvases.find(
    (canvas) => canvas.title === EXAMPLE_WORKSPACE_TITLE
  );

  const filteredWorkspaces = canvases
    .filter((canvas) => {
      const tags = canvas.nodes.flatMap((node) => node.data.paper?.tags ?? []);

      return [canvas.title, ...tags]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase());
    })
    .sort((first, second) => {
      if (sortBy === "papers") {
        return (
          second.nodes.filter((node) => node.data.type === "paper").length -
          first.nodes.filter((node) => node.data.type === "paper").length
        );
      }

      if (sortBy === "insights") {
        return (
          second.nodes.filter((node) => node.data.type === "insight").length -
          first.nodes.filter((node) => node.data.type === "insight").length
        );
      }

      if (sortBy === "created") {
        return (
          new Date(second.createdAt).getTime() -
          new Date(first.createdAt).getTime()
        );
      }

      return (
        new Date(second.lastAccessed).getTime() -
        new Date(first.lastAccessed).getTime()
      );
    });

  const handleOpenWorkspace = (id: string) => {
    switchCanvas(id);
    router.push("/");
  };

  const handleNewWorkspace = () => {
    setPendingAction(null);
    setShowCreateDialog(true);
  };

  const handleCreateWorkspace = async (title: string) => {
    const id = await createCanvas(title.trim());

    switchCanvas(id);

    setShowCreateDialog(false);
    setPendingAction(null);

    toast.success("Workspace created");

    router.push(pendingAction ? `/?import=${pendingAction}` : "/");
  };

  const handleQuickAction = (action: QuickAction) => {
    const state = useCanvasStore.getState();

    const workspace =
      state.canvases.find((canvas) => canvas.id === state.activeCanvasId) ??
      state.canvases[0];

    if (!workspace) {
      setPendingAction(action);
      setShowCreateDialog(true);
      return;
    }

    switchCanvas(workspace.id);

    router.push(`/?import=${action}`);
  };

  const handleCreateExample = async () => {
    if (creatingExample) return;

    if (existingExample) {
      handleOpenWorkspace(existingExample.id);
      return;
    }

    setCreatingExample(true);

    try {
      const graph = createExampleGraph();

      const id = await createCanvas(EXAMPLE_WORKSPACE_TITLE);

      switchCanvas(id);

      const state = useCanvasStore.getState();

      state.setNodes(graph.nodes);
      state.setEdges(graph.edges);

      toast.success("Example workspace created");

      router.push("/");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to create example workspace."
      );
    } finally {
      setCreatingExample(false);
    }
  };

  const handleRenameWorkspace = async (title: string) => {
    if (!workspaceToRename) return;

    await renameCanvas(workspaceToRename.id, title.trim());

    setWorkspaceToRename(null);

    toast.success("Workspace renamed");
  };

  const handleDeleteWorkspace = async () => {
    if (!workspaceToDelete) return;

    await deleteCanvas(workspaceToDelete.id);

    setWorkspaceToDelete(null);

    toast.success("Workspace deleted");
  };

  const stats = [
    {
      label: "Workspaces",
      value: canvases.length,
      icon: Network,
      color: "bg-primary/10 text-primary",
    },
    {
      label: "Unique papers",
      value: totalPapers,
      icon: BookOpen,
      color: "bg-blue-500/10 text-blue-600",
    },
    {
      label: "Research insights",
      value: totalInsights,
      icon: Lightbulb,
      color: "bg-amber-500/10 text-amber-600",
    },
  ];

  const quickActions = [
    {
      title: "New workspace",
      description: "Start a new research project.",
      icon: Plus,
      action: handleNewWorkspace,
    },
    {
      title: "Discover papers",
      description: "Search academic publications.",
      icon: Search,
      action: () => handleQuickAction("search"),
    },
    {
      title: "Upload a PDF",
      description: "Import and extract paper text.",
      icon: Upload,
      action: () => handleQuickAction("pdf"),
    },
    {
      title: "Paper library",
      description: "Browse your collected research.",
      icon: Library,
      action: () => router.push("/paper-library"),
    },
  ];

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-4 sm:px-6">
        <div>
          <h1 className="text-base font-semibold">Overview</h1>

          <p className="mt-1 text-xs text-muted-foreground">
            Your research workspace
          </p>
        </div>

        <button
          type="button"
          onClick={handleNewWorkspace}
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Plus size={15} />
          New workspace
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6 scrollbar-thin sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-8">
          <div>
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
              {canvases.length ? "Welcome back" : "Welcome to Research Canvas"}
            </h2>

            <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Discover research papers, connect ideas and turn your reading into
              meaningful insights.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {stats.map(({ label, value, icon: Icon, color }) => (
              <div
                key={label}
                className="flex items-center gap-4 rounded-xl border border-border bg-card p-4"
              >
                <div
                  className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${color}`}
                >
                  <Icon size={21} />
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">{label}</p>

                  <p className="mt-1 text-xl font-semibold tabular-nums">
                    {value}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <section>
            <h2 className="mb-3 text-sm font-semibold">Quick actions</h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {quickActions.map(
                ({ title, description, icon: Icon, action }) => (
                  <button
                    key={title}
                    type="button"
                    onClick={action}
                    className="group flex cursor-pointer flex-col items-start rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                  >
                    <div className="flex w-full items-center justify-between">
                      <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon size={18} />
                      </div>

                      <ArrowRight
                        size={15}
                        className="text-muted-foreground transition-colors group-hover:text-primary"
                      />
                    </div>

                    <h3 className="mt-4 text-xs font-semibold">{title}</h3>

                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                  </button>
                )
              )}
            </div>
          </section>

          <section className="relative overflow-hidden rounded-xl border border-primary/20 bg-primary/5 p-5 sm:p-6">
            <div className="flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <div className="flex items-center gap-2 text-primary">
                  <Sparkles size={16} />

                  <span className="text-[11px] font-medium">
                    Explore an example
                  </span>
                </div>

                <h2 className="mt-3 text-base font-semibold">
                  Exploring language models
                </h2>

                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Explore a ready-to-use research workspace with academic
                  papers, connected ideas and example research questions.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <BookOpen size={13} />3 research papers
                  </span>

                  <span className="flex items-center gap-1.5">
                    <Network size={13} />
                    Connected canvas
                  </span>

                  <span className="flex items-center gap-1.5">
                    <Sparkles size={13} />
                    AI-ready context
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={creatingExample}
                onClick={handleCreateExample}
                className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creatingExample ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <ArrowRight size={15} />
                )}

                {creatingExample
                  ? "Creating workspace..."
                  : existingExample
                  ? "Open example"
                  : "Try example workspace"}
              </button>
            </div>
          </section>

          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">My workspaces</h2>

                <p className="mt-1 text-[11px] text-muted-foreground">
                  {canvases.length} research{" "}
                  {canvases.length === 1 ? "workspace" : "workspaces"}
                </p>
              </div>

              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-card px-3">
                  <Search
                    size={14}
                    className="shrink-0 text-muted-foreground"
                  />

                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search workspaces..."
                    aria-label="Search workspaces"
                    className="h-9 min-w-0 flex-1 bg-transparent text-xs outline-none sm:w-40"
                  />
                </div>

                <div className="relative shrink-0">
                  <select
                    value={sortBy}
                    onChange={(event) =>
                      setSortBy(event.target.value as SortOption)
                    }
                    aria-label="Sort workspaces"
                    className="h-9 cursor-pointer appearance-none rounded-lg border border-border bg-card pl-3 pr-8 text-xs outline-none"
                  >
                    <option value="recent">Recently updated</option>

                    <option value="papers">Most papers</option>

                    <option value="insights">Most insights</option>

                    <option value="created">Recently created</option>
                  </select>

                  <ChevronDown
                    size={13}
                    className="pointer-events-none absolute right-3 top-3 text-muted-foreground"
                  />
                </div>
              </div>
            </div>

            {filteredWorkspaces.length === 0 ? (
              <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-5 text-center">
                <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
                  <Layers size={22} className="text-muted-foreground" />
                </div>

                <h3 className="mt-3 text-sm font-medium">
                  {canvases.length
                    ? "No matching workspaces"
                    : "Create your first workspace"}
                </h3>

                <p className="mt-2 max-w-sm text-xs leading-relaxed text-muted-foreground">
                  {canvases.length
                    ? "Try searching for another workspace."
                    : "Keep your research papers, notes and ideas organized in one place."}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    canvases.length ? setQuery("") : handleNewWorkspace()
                  }
                  className="mt-4 cursor-pointer rounded-lg border border-border bg-card px-4 py-2 text-xs font-medium hover:bg-muted"
                >
                  {canvases.length ? "Clear search" : "Create workspace"}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredWorkspaces.map((workspace) => (
                  <SessionCard
                    key={workspace.id}
                    workspace={workspace}
                    onClick={() => handleOpenWorkspace(workspace.id)}
                    onRename={() => setWorkspaceToRename(workspace)}
                    onDelete={() => setWorkspaceToDelete(workspace)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <InputDialog
        open={showCreateDialog}
        title="New workspace"
        description={
          pendingAction
            ? "Create a workspace for your research papers."
            : "Create a workspace to organize your research."
        }
        label="Workspace name"
        placeholder="e.g. Language Model Research"
        confirmLabel="Create workspace"
        onClose={() => {
          setShowCreateDialog(false);
          setPendingAction(null);
        }}
        onConfirm={handleCreateWorkspace}
      />

      <InputDialog
        open={Boolean(workspaceToRename)}
        title="Rename workspace"
        description="Update your workspace name."
        label="Workspace name"
        initialValue={workspaceToRename?.title ?? ""}
        confirmLabel="Save changes"
        onClose={() => setWorkspaceToRename(null)}
        onConfirm={handleRenameWorkspace}
      />

      <ConfirmDialog
        open={Boolean(workspaceToDelete)}
        title="Delete workspace"
        description={`Are you sure you want to delete "${
          workspaceToDelete?.title ?? ""
        }"? All research nodes and connections in this workspace will be removed.`}
        confirmLabel="Delete workspace"
        variant="danger"
        onClose={() => setWorkspaceToDelete(null)}
        onConfirm={handleDeleteWorkspace}
      />
    </section>
  );
}
