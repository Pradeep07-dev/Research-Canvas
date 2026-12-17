"use client";

import React, { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";

import {
  FileText,
  Lightbulb,
  HelpCircle,
  StickyNote,
  Layers,
  ExternalLink,
  AlertTriangle,
  Sparkles,
  X,
} from "lucide-react";

import type { ResearchFlowNode } from "@/src/store/canvasStore";
import { useCanvasStore } from "@/src/store/canvasStore";
import { getNodeColors } from "@/src/lib/nodeColors";

interface DeleteButtonProps {
  onDelete: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

function DeleteButton({ onDelete }: DeleteButtonProps) {
  return (
    <button
      type="button"
      onClick={onDelete}
      className="nodrag nopan absolute -top-2 -right-2 z-10 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-destructive text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 hover:bg-red-600"
      title="Delete node"
      aria-label="Delete node"
    >
      <X size={10} />
    </button>
  );
}

const handlePositions = [
  { id: "top", position: Position.Top },
  { id: "right", position: Position.Right },
  { id: "bottom", position: Position.Bottom },
  { id: "left", position: Position.Left },
];

function ResearchNodeComponent({
  data,
  selected,
  id,
}: NodeProps<ResearchFlowNode>) {
  const removeNode = useCanvasStore((state) => state.removeNode);
  const selectNode = useCanvasStore((state) => state.selectNode);

  const colors = getNodeColors(data);

  const handleDelete = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();

    removeNode(id);
    selectNode(null);
  };

  const baseClass = `
    group relative cursor-pointer select-none rounded-xl
    border transition-shadow duration-150
    ${selected ? "" : "shadow-node hover:shadow-md"}
  `;

  const labelClass = "text-[10px] font-semibold uppercase tracking-wider";

  const getNodeStyle = (width: number): React.CSSProperties => ({
    width,
    backgroundColor: colors.background,
    borderColor: selected ? colors.accent : colors.border,
    boxShadow: selected
      ? `0 0 0 1px ${colors.accent}, 0 0 0 4px ${colors.accent}15`
      : undefined,
  });

  const renderHandles = () => (
    <>
      {handlePositions.map(({ id, position }) => (
        <Handle
          key={id}
          id={id}
          type="source"
          position={position}
          className="research-handle"
          style={{
            backgroundColor: "#FFFFFF",
            border: `1.5px solid ${colors.accent}`,
            width: 10,
            height: 10,
          }}
        />
      ))}
    </>
  );

  if (data.type === "paper" && data.paper) {
    const p = data.paper;

    const statusColors: Record<string, string> = {
      unread: "bg-muted text-muted-foreground",
      reviewing: "border border-amber-200 bg-amber-50 text-amber-700",
      annotated: "border border-blue-200 bg-blue-50 text-blue-700",
      connected: "border border-violet-200 bg-violet-50 text-violet-700",
      synthesized: "border border-emerald-200 bg-emerald-50 text-emerald-700",
    };

    return (
      <div className={baseClass} style={getNodeStyle(260)}>
        <DeleteButton onDelete={handleDelete} />

        {renderHandles()}

        <div className="p-3.5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div className="flex shrink-0 items-center gap-1.5">
              <FileText size={14} style={{ color: colors.accent }} />

              <span className={labelClass} style={{ color: colors.accent }}>
                Paper
              </span>
            </div>

            <div className={`tag-chip text-[10px] ${statusColors[p.status]}`}>
              {p.status}
            </div>
          </div>

          <h3 className="mb-1.5 line-clamp-2 text-[13px] font-semibold leading-snug text-foreground">
            {p.title}
          </h3>

          <p className="mb-2 truncate text-[11px] text-muted-foreground">
            {p.authors.slice(0, 2).join(", ")}
            {p.authors.length > 2 ? " et al." : ""}
            {" · "}
            {p.year}
            {" · "}
            {p.venue}
          </p>

          <p className="mb-2.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
            {p.aiSummary}
          </p>

          <div className="mb-2.5 flex flex-wrap gap-1">
            {p.tags.slice(0, 3).map((tag) => (
              <span
                key={`${p.id}-${tag}`}
                className="tag-chip bg-muted text-[10px] text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <span className="font-tabular text-[10px] text-muted-foreground">
              {p.citations.toLocaleString()} citations
            </span>

            <button
              type="button"
              className="nodrag nopan text-muted-foreground transition-colors hover:text-primary"
              title="View paper details"
              aria-label="View paper details"
              onClick={(e) => {
                e.stopPropagation();
                selectNode(id);
              }}
            >
              <ExternalLink size={12} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (data.type === "insight" && data.insight) {
    const ins = data.insight;

    const insightTypeConfig: Record<
      string,
      {
        icon: React.ElementType;
        label: string;
      }
    > = {
      synthesis: {
        icon: Sparkles,
        label: "Synthesis",
      },
      contradiction: {
        icon: AlertTriangle,
        label: "Contradiction",
      },
      gap: {
        icon: HelpCircle,
        label: "Gap",
      },
      theme: {
        icon: Lightbulb,
        label: "Theme",
      },
    };

    const cfg = insightTypeConfig[ins.type] || insightTypeConfig.synthesis;

    return (
      <div className={baseClass} style={getNodeStyle(240)}>
        <DeleteButton onDelete={handleDelete} />

        {renderHandles()}

        <div className="p-3.5">
          <div className="mb-2 flex items-center gap-1.5">
            <cfg.icon size={14} style={{ color: colors.accent }} />

            <span className={labelClass} style={{ color: colors.accent }}>
              AI {cfg.label}
            </span>

            <span className="ml-auto font-tabular text-[10px] text-muted-foreground">
              {Math.round(ins.confidence * 100)}%
            </span>
          </div>

          <p className="line-clamp-4 text-[12px] leading-relaxed text-foreground">
            {ins.content}
          </p>

          <p className="mt-2 text-[10px] text-muted-foreground">
            From {ins.sourceIds.length} paper
            {ins.sourceIds.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>
    );
  }

  if (data.type === "question" && data.question) {
    const q = data.question;

    return (
      <div className={baseClass} style={getNodeStyle(220)}>
        <DeleteButton onDelete={handleDelete} />

        {renderHandles()}

        <div className="p-3.5">
          <div className="mb-2 flex items-center gap-1.5">
            <HelpCircle size={14} style={{ color: colors.accent }} />

            <span className={labelClass} style={{ color: colors.accent }}>
              Question
            </span>

            {q.answered && (
              <span className="ml-auto text-[10px] font-medium text-emerald-600">
                Answered
              </span>
            )}
          </div>

          <p className="line-clamp-3 text-[12px] leading-snug text-foreground">
            {q.text}
          </p>
        </div>
      </div>
    );
  }

  if (data.type === "note" && data.note) {
    const n = data.note;

    return (
      <div className={baseClass} style={getNodeStyle(200)}>
        <DeleteButton onDelete={handleDelete} />

        {renderHandles()}

        <div className="p-3.5">
          <div className="mb-2 flex items-center gap-1.5">
            <StickyNote size={14} style={{ color: colors.accent }} />

            <span className={labelClass} style={{ color: colors.accent }}>
              Note
            </span>
          </div>

          <p className="text-[12px] leading-relaxed text-foreground">
            {n.content}
          </p>
        </div>
      </div>
    );
  }

  if (data.type === "cluster" && data.cluster) {
    const c = data.cluster;

    return (
      <div className={baseClass} style={getNodeStyle(180)}>
        <DeleteButton onDelete={handleDelete} />

        {renderHandles()}

        <div className="p-3.5">
          <div className="mb-2 flex items-center gap-1.5">
            <Layers size={14} style={{ color: colors.accent }} />

            <span className={labelClass} style={{ color: colors.accent }}>
              Cluster
            </span>
          </div>

          <p className="mb-1 text-[13px] font-semibold text-foreground">
            {c.label}
          </p>

          <p className="text-[11px] text-muted-foreground">{c.theme}</p>

          <p
            className="mt-1.5 text-[10px] font-medium"
            style={{ color: colors.accent }}
          >
            {c.paperCount} papers
          </p>
        </div>
      </div>
    );
  }

  return null;
}

export default memo(ResearchNodeComponent);
