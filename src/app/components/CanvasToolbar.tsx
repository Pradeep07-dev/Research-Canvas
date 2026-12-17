"use client";
import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Plus,
  Minus,
  Maximize2,
  FileText,
  Lightbulb,
  HelpCircle,
  StickyNote,
  Layers,
  Trash2,
  MousePointer2,
  Hand,
  SquarePlus,
} from "lucide-react";
import { useCanvasStore } from "@/src/store/canvasStore";
import type {
  ResearchNodeData,
  ResearchFlowNode,
  NodeType,
} from "@/src/store/canvasStore";

interface CanvasToolbarProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitView: () => void;
  zoom: number;
  interactionMode: "select" | "pan";
  onInteractionModeChange: (mode: "select" | "pan") => void;
}

export default function CanvasToolbar({
  onZoomIn,
  onZoomOut,
  onFitView,
  zoom,
  interactionMode,
  onInteractionModeChange,
}: CanvasToolbarProps) {
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const addNode = useCanvasStore((state) => state.addNode);

  const nodes = useCanvasStore((state) => state.nodes);

  const edges = useCanvasStore((state) => state.edges);

  const deleteSelectedElements = useCanvasStore(
    (state) => state.deleteSelectedElements
  );

  const hasSelection =
    nodes.some((node) => node.selected) || edges.some((edge) => edge.selected);

  useEffect(() => {
    if (!addMenuOpen) return;

    const handler = (event: PointerEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Element)
      ) {
        setAddMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handler);

    return () => {
      document.removeEventListener("pointerdown", handler);
    };
  }, [addMenuOpen]);

  const getNewPosition = () => {
    const count = nodes.length;
    return { x: 200 + (count % 5) * 280, y: 200 + Math.floor(count / 5) * 200 };
  };

  const handleAddNode = useCallback(
    (type: NodeType) => {
      const id = `${type}-${Date.now()}`;
      const position = getNewPosition();
      let nodeData: ResearchNodeData;

      if (type === "paper") {
        nodeData = {
          type: "paper",
          paper: {
            id,
            title: "New Research Paper",
            authors: ["Author, A."],
            year: new Date().getFullYear(),
            venue: "Venue",
            abstract: "Add your paper abstract here.",
            tags: ["research"],
            citations: 0,
            aiSummary: "Add an AI summary for this paper.",
            status: "unread",
          },
        };
      } else if (type === "insight") {
        nodeData = {
          type: "insight",
          insight: {
            id,
            content: "Add your AI insight here.",
            sourceIds: [],
            type: "synthesis",
            confidence: 0.8,
          },
        };
      } else if (type === "question") {
        nodeData = {
          type: "question",
          question: {
            id,
            text: "What is your research question?",
            relatedPaperIds: [],
            answered: false,
          },
        };
      } else if (type === "note") {
        nodeData = {
          type: "note",
          note: {
            id,
            content: "Add your note here.",
            color: "amber",
          },
        };
      } else {
        nodeData = {
          type: "cluster",
          cluster: {
            id,
            label: "New Cluster",
            paperCount: 0,
            theme: "Add theme description",
          },
        };
      }

      const newNode: ResearchFlowNode = {
        id,
        type: "researchNode",
        position,
        data: nodeData,
      };

      addNode(newNode);
      setAddMenuOpen(false);
    },
    [addNode, nodes]
  );

  const handleDeleteSelected = useCallback(() => {
    deleteSelectedElements();
  }, [deleteSelectedElements]);

  const addOptions: {
    label: string;
    icon: React.ElementType;
    color: string;
    type: NodeType;
  }[] = [
    {
      label: "Research Paper",
      icon: FileText,
      color: "text-primary",
      type: "paper",
    },
    {
      label: "AI Insight",
      icon: Lightbulb,
      color: "text-violet-500",
      type: "insight",
    },
    {
      label: "Question",
      icon: HelpCircle,
      color: "text-amber-500",
      type: "question",
    },
    { label: "Note", icon: StickyNote, color: "text-amber-600", type: "note" },
    {
      label: "Cluster",
      icon: Layers,
      color: "text-violet-600",
      type: "cluster",
    },
  ];

  return (
    <div className="pointer-events-none absolute bottom-3 left-3 z-20 sm:bottom-5 sm:left-5">
      <div className="pointer-events-auto flex items-center gap-0.5 rounded-xl border border-border bg-card p-1 shadow-sm sm:gap-1 sm:p-1.5">
        <ToolbarButton
          icon={MousePointer2}
          label="Select"
          active={interactionMode === "select"}
          onClick={() => onInteractionModeChange("select")}
        />

        <ToolbarButton
          icon={Hand}
          label="Pan"
          active={interactionMode === "pan"}
          onClick={() => onInteractionModeChange("pan")}
        />

        <div className="mx-0.5 h-5 w-px bg-border" />

        <ToolbarButton icon={Minus} label="Zoom out" onClick={onZoomOut} />

        <span className="min-w-9 select-none text-center text-[11px] font-medium tabular-nums text-foreground sm:min-w-11 sm:text-xs">
          {Math.round(zoom * 100)}%
        </span>

        <ToolbarButton icon={Plus} label="Zoom in" onClick={onZoomIn} />

        <ToolbarButton
          icon={Maximize2}
          label="Fit to view"
          onClick={onFitView}
        />

        <div className="mx-0.5 h-5 w-px bg-border" />

        <div className="relative" ref={menuRef}>
          <ToolbarButton
            icon={SquarePlus}
            label="Add node"
            active={addMenuOpen}
            onClick={() => setAddMenuOpen((prev) => !prev)}
          />

          {addMenuOpen && (
            <div className="absolute bottom-full right-0 z-50 mb-3 w-52 rounded-xl border border-border bg-card p-1.5 shadow-lg">
              <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Add to canvas
              </p>

              {addOptions.map((option) => (
                <button
                  key={option.type}
                  type="button"
                  onClick={() => {
                    handleAddNode(option.type);
                    onInteractionModeChange("select");
                  }}
                  className="flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted"
                >
                  <option.icon size={16} className={option.color} />

                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {hasSelection && (
          <ToolbarButton
            icon={Trash2}
            label="Delete selected node"
            onClick={handleDeleteSelected}
          />
        )}
      </div>
    </div>
  );
}

interface ToolbarButtonProps {
  icon: React.ElementType;
  label: string;
  onClick: () => void;
  active?: boolean;
}

function ToolbarButton({
  icon: Icon,
  label,
  onClick,
  active = false,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors sm:size-9 ${
        active
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      <Icon size={16} />
    </button>
  );
}
