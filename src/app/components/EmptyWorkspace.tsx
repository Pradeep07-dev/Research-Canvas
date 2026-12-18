"use client";

import { Network, Plus } from "lucide-react";

interface EmptyWorkspaceProps {
  onCreate: () => void;
}

export default function EmptyWorkspace({ onCreate }: EmptyWorkspaceProps) {
  return (
    <div className="flex h-full min-h-0 w-full items-center justify-center bg-background p-6">
      <div className="flex max-w-[340px] flex-col items-center text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/10 bg-primary/5">
          <Network size={30} className="text-primary" />
        </div>

        <h2 className="text-lg font-semibold text-foreground">
          Start your research
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Create a workspace to collect papers, connect ideas and explore your
          research with AI.
        </p>

        <button
          type="button"
          onClick={onCreate}
          className="mt-6 flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          <Plus size={16} />
          Create workspace
        </button>
      </div>
    </div>
  );
}
