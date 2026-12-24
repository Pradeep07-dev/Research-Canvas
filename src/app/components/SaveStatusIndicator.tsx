"use client";

import {
  CloudCheck,
  CloudUpload,
  CloudAlert,
  Loader2,
  RefreshCw,
} from "lucide-react";

import { useCanvasStore } from "@/src/store/canvasStore";

import {
  useAutosaveStore,
  savePendingWorkspace,
} from "@/src/lib/canvasAutosave";

export default function SaveStatusIndicator() {
  const activeCanvasId = useCanvasStore((state) => state.activeCanvasId);

  const status = useAutosaveStore(
    (state) => state.statuses[activeCanvasId] ?? "saved"
  );

  if (!activeCanvasId) return null;

  if (status === "error") {
    return (
      <button
        type="button"
        onClick={() => void savePendingWorkspace(activeCanvasId)}
        title="Save failed. Click to retry."
        className="flex cursor-pointer items-center gap-1.5 text-[11px] text-red-500 hover:text-red-600"
      >
        <CloudAlert size={14} className="shrink-0" />

        <span>Save failed</span>

        <RefreshCw size={11} />
      </button>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground"
    >
      {status === "saving" ? (
        <>
          <Loader2 size={13} className="shrink-0 animate-spin" />

          <span>Saving...</span>
        </>
      ) : status === "unsaved" ? (
        <>
          <CloudUpload size={14} className="shrink-0" />

          <span>Unsaved changes</span>
        </>
      ) : (
        <>
          <CloudCheck size={14} className="shrink-0" />

          <span>All changes saved</span>
        </>
      )}
    </div>
  );
}
