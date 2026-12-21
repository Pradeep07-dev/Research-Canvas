"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, SlidersHorizontal, Layers } from "lucide-react";
import toast from "react-hot-toast";

import SessionCard from "./SessionCard";

import { useCanvasStore, type CanvasSession } from "@/src/store/canvasStore";

import InputDialog from "@/src/components/ui/InputDialog";
import ConfirmDialog from "@/src/components/ui/ConfirmDialog";

type SortKey = "recent" | "papers" | "insights" | "created";

export default function ResearchSessionsScreen() {
  const router = useRouter();

  const canvases = useCanvasStore((state) => state.canvases);

  const createCanvas = useCanvasStore((state) => state.createCanvas);

  const switchCanvas = useCanvasStore((state) => state.switchCanvas);

  const renameCanvas = useCanvasStore((state) => state.renameCanvas);

  const deleteCanvas = useCanvasStore((state) => state.deleteCanvas);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("recent");

  const [showCreateDialog, setShowCreateDialog] = useState(false);

  const [workspaceToRename, setWorkspaceToRename] =
    useState<CanvasSession | null>(null);

  const [workspaceToDelete, setWorkspaceToDelete] =
    useState<CanvasSession | null>(null);

  const query = search.trim().toLowerCase();

  const totalPapers = canvases.reduce(
    (total, canvas) =>
      total + canvas.nodes.filter((node) => node.data.type === "paper").length,
    0
  );

  const filtered = canvases.filter((canvas) => {
    const matchesTitle = canvas.title.toLowerCase().includes(query);

    const matchesTags = canvas.nodes.some((node) =>
      node.data.paper?.tags.some((tag) => tag.toLowerCase().includes(query))
    );

    return matchesTitle || matchesTags;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sort === "papers") {
      return (
        b.nodes.filter((node) => node.data.type === "paper").length -
        a.nodes.filter((node) => node.data.type === "paper").length
      );
    }

    if (sort === "insights") {
      return (
        b.nodes.filter((node) => node.data.type === "insight").length -
        a.nodes.filter((node) => node.data.type === "insight").length
      );
    }

    if (sort === "created") {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }

    return (
      new Date(b.lastAccessed).getTime() - new Date(a.lastAccessed).getTime()
    );
  });

  const handleOpenWorkspace = (id: string) => {
    switchCanvas(id);
    router.push("/");
  };

  const handleCreateWorkspace = async (title: string) => {
    const id = await createCanvas(title.trim());

    toast.success("Workspace created");

    handleOpenWorkspace(id);
  };

  const handleRenameWorkspace = async (title: string) => {
    if (!workspaceToRename) return;

    await renameCanvas(workspaceToRename.id, title.trim());

    toast.success("Workspace renamed");
  };

  const handleDeleteWorkspace = async () => {
    if (!workspaceToDelete) return;

    await deleteCanvas(workspaceToDelete.id);

    toast.success("Workspace deleted");
  };

  return (
    <div className="relative flex h-full min-h-0 min-w-0 overflow-hidden">
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-5 sm:px-8">
          <div className="min-w-0">
            <h1 className="mb-0.5 text-[18px] font-semibold text-foreground sm:text-[20px]">
              Workspaces
            </h1>

            <p className="text-[12px] text-muted-foreground sm:text-[13px]">
              {canvases.length}{" "}
              {canvases.length === 1 ? "workspace" : "workspaces"} ·{" "}
              {totalPapers} papers total
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateDialog(true)}
            className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-primary px-3 py-2 text-[12px] font-medium text-primary-foreground transition-all hover:bg-primary/90 active:scale-95 sm:px-4 sm:text-[13px]"
          >
            <Plus size={14} />

            <span className="hidden sm:inline">New Workspace</span>

            <span className="sm:hidden">New</span>
          </button>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-4 py-3.5 sm:gap-3 sm:px-8">
          <div className="flex min-w-[140px] max-w-xs flex-1 items-center gap-2 rounded-lg bg-muted px-3 py-2">
            <Search size={13} className="shrink-0 text-muted-foreground" />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search workspaces..."
              aria-label="Search workspaces"
              className="min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
            />
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <SlidersHorizontal size={13} className="text-muted-foreground" />

            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              aria-label="Sort workspaces"
              className="cursor-pointer bg-transparent text-[12px] text-muted-foreground outline-none transition-colors hover:text-foreground"
            >
              <option value="recent">Most recent</option>

              <option value="papers">Most papers</option>

              <option value="insights">Most insights</option>

              <option value="created">Date created</option>
            </select>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 scrollbar-thin sm:px-8">
          {sorted.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-muted">
                {canvases.length > 0 ? (
                  <Search size={20} className="text-muted-foreground" />
                ) : (
                  <Layers size={20} className="text-muted-foreground" />
                )}
              </div>

              <p className="mb-1 text-[14px] font-medium text-foreground">
                {canvases.length > 0
                  ? "No workspaces found"
                  : "No workspaces yet"}
              </p>

              <p className="text-[12px] text-muted-foreground">
                {canvases.length > 0
                  ? "Try a different search."
                  : "Create a workspace to organize your research."}
              </p>

              <button
                type="button"
                onClick={() => {
                  if (canvases.length > 0) {
                    setSearch("");
                  } else {
                    setShowCreateDialog(true);
                  }
                }}
                className="mt-4 cursor-pointer text-xs font-medium text-primary hover:underline"
              >
                {canvases.length > 0 ? "Clear search" : "Create workspace"}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {sorted.map((workspace) => (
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
        </div>
      </div>

      <InputDialog
        open={showCreateDialog}
        title="New workspace"
        description="Create a workspace to organize your research."
        label="Workspace name"
        placeholder="e.g. LLM Architecture Research"
        confirmLabel="Create workspace"
        onClose={() => setShowCreateDialog(false)}
        onConfirm={handleCreateWorkspace}
      />

      <InputDialog
        open={workspaceToRename !== null}
        title="Rename workspace"
        label="Workspace name"
        initialValue={workspaceToRename?.title ?? ""}
        confirmLabel="Save changes"
        onClose={() => setWorkspaceToRename(null)}
        onConfirm={handleRenameWorkspace}
      />

      <ConfirmDialog
        open={workspaceToDelete !== null}
        title="Delete workspace?"
        description={`Are you sure you want to delete "${
          workspaceToDelete?.title ?? ""
        }"? All research items and connections in this workspace will be permanently deleted.`}
        confirmLabel="Delete workspace"
        variant="danger"
        onClose={() => setWorkspaceToDelete(null)}
        onConfirm={handleDeleteWorkspace}
      />
    </div>
  );
}
