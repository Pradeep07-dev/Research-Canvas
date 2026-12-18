"use client";

import { useEffect, type ReactNode } from "react";

import { Loader2, AlertCircle } from "lucide-react";

import { useCanvasStore } from "@/src/store/canvasStore";
import { useResearchChatStore } from "@/src/store/researchChatStore";

interface WorkspaceInitializerProps {
  children: ReactNode;
}

export default function WorkspaceInitializer({
  children,
}: WorkspaceInitializerProps) {
  const loadWorkspaces = useCanvasStore((state) => state.loadWorkspaces);

  const isLoading = useCanvasStore((state) => state.isLoadingWorkspaces);

  const error = useCanvasStore((state) => state.workspaceError);

  useEffect(() => {
    useResearchChatStore.getState().resetConversations();

    void loadWorkspaces();
  }, [loadWorkspaces]);

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={26} className="animate-spin text-primary" />

          <p className="text-sm text-muted-foreground">
            Loading your workspaces...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6">
        <div className="flex flex-col items-center gap-3">
          <AlertCircle size={28} className="text-red-500" />

          <p className="text-sm text-muted-foreground">{error}</p>

          <button
            onClick={() => void loadWorkspaces()}
            className="cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
