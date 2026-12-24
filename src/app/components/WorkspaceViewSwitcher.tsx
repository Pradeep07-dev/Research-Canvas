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
      className="grid w-full grid-cols-3 items-center gap-1 rounded-lg border border-border bg-muted/60 p-1 @min-[920px]:w-[300px]"
    >
      {views.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          title={`${label} view`}
          aria-label={`${label} view`}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors @min-[920px]:min-h-10 @min-[920px]:text-[13px] ${
            value === id
              ? "bg-card text-primary shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Icon size={16} />

          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}
