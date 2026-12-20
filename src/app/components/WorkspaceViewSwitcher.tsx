"use client";

import { Network, Table2, List } from "lucide-react";

export type WorkspaceView = "canvas" | "table" | "list";

interface WorkspaceViewSwitcherProps {
  value: WorkspaceView;
  onChange: (view: WorkspaceView) => void;
}

const views = [
  {
    id: "canvas",
    label: "Canvas",
    icon: Network,
  },
  {
    id: "table",
    label: "Table",
    icon: Table2,
  },
  {
    id: "list",
    label: "List",
    icon: List,
  },
] as const;

export default function WorkspaceViewSwitcher({
  value,
  onChange,
}: WorkspaceViewSwitcherProps) {
  return (
    <div
      role="group"
      aria-label="Workspace view"
      className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-muted/60 p-1"
    >
      {views.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          title={`${label} view`}
          aria-label={`${label} view`}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
            value === id
              ? "bg-card text-primary shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Icon size={14} />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}
