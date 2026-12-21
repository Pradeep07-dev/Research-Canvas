"use client";

import {
  FileText,
  Lightbulb,
  HelpCircle,
  Clock,
  Pencil,
  Trash2,
} from "lucide-react";

import type { CanvasSession } from "@/src/store/canvasStore";

interface SessionCardProps {
  workspace: CanvasSession;
  onClick: () => void;
  onRename: () => void;
  onDelete: () => void;
}

export default function SessionCard({
  workspace,
  onClick,
  onRename,
  onDelete,
}: SessionCardProps) {
  const paperCount = workspace.nodes.filter(
    (node) => node.data.type === "paper"
  ).length;

  const insightCount = workspace.nodes.filter(
    (node) => node.data.type === "insight"
  ).length;

  const questionCount = workspace.nodes.filter(
    (node) => node.data.type === "question"
  ).length;

  const tags = [
    ...new Set(workspace.nodes.flatMap((node) => node.data.paper?.tags ?? [])),
  ];

  return (
    <article className="session-card-hover flex min-w-0 flex-col rounded-xl border border-border bg-card p-5 transition-all duration-200 hover:border-primary/30">
      <div className="mb-2.5 flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onClick}
          className="min-w-0 flex-1 cursor-pointer text-left"
        >
          <h3 className="break-words text-[14px] font-semibold leading-snug text-foreground hover:text-primary">
            {workspace.title}
          </h3>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onRename}
            title="Rename workspace"
            aria-label={`Rename ${workspace.title}`}
            className="flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Pencil size={13} />
          </button>

          <button
            type="button"
            onClick={onDelete}
            title="Delete workspace"
            aria-label={`Delete ${workspace.title}`}
            className="flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onClick}
        className="flex flex-1 cursor-pointer flex-col text-left"
      >
        <p className="mb-3.5 text-[12px] leading-relaxed text-muted-foreground">
          {workspace.nodes.length === 0
            ? "No research items yet"
            : `${workspace.nodes.length} research items · ${workspace.edges.length} connections`}
        </p>

        <div className="mb-3.5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-1.5">
            <FileText size={11} className="text-muted-foreground" />
            <span className="font-tabular text-[11px] text-muted-foreground">
              {paperCount} papers
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Lightbulb size={11} className="text-violet-500" />
            <span className="font-tabular text-[11px] text-muted-foreground">
              {insightCount} insights
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <HelpCircle size={11} className="text-amber-500" />
            <span className="font-tabular text-[11px] text-muted-foreground">
              {questionCount} questions
            </span>
          </div>
        </div>

        <div className="mb-3 flex min-h-6 flex-wrap gap-1">
          {tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="tag-chip bg-muted text-[10px] text-muted-foreground"
            >
              {tag}
            </span>
          ))}

          {tags.length > 3 && (
            <span className="px-1 text-[10px] text-muted-foreground">
              +{tags.length - 3}
            </span>
          )}

          {tags.length === 0 && (
            <span className="text-[11px] text-muted-foreground">
              No research tags
            </span>
          )}
        </div>

        <div className="mt-auto flex w-full items-center gap-1.5 border-t border-border pt-2.5">
          <Clock size={11} className="shrink-0 text-muted-foreground" />

          <span className="text-[11px] text-muted-foreground">
            Updated{" "}
            {new Date(workspace.lastAccessed).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>
      </button>
    </article>
  );
}
