"use client";

import { useRef, useState } from "react";

import { Save, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { useCanvasStore } from "@/src/store/canvasStore";

export default function SaveWorkspaceButton() {
  const activeCanvasId = useCanvasStore((state) => state.activeCanvasId);

  const saveCanvas = useCanvasStore((state) => state.saveCanvas);

  const [isSaving, setIsSaving] = useState(false);

  const savingRef = useRef(false);

  const handleSave = async () => {
    if (!activeCanvasId || savingRef.current) {
      return;
    }

    savingRef.current = true;
    setIsSaving(true);

    try {
      await saveCanvas(activeCanvasId);

      toast.success("Workspace saved");
    } catch (error) {
      console.error("Workspace save failed:", error);

      toast.error("Unable to save workspace");
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  return (
    <button
      type="button"
      disabled={!activeCanvasId || isSaving}
      onClick={() => void handleSave()}
      title="Save workspace"
      aria-label={isSaving ? "Saving workspace" : "Save workspace"}
      aria-busy={isSaving}
      className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
    >
      {isSaving ? (
        <Loader2 size={16} className="animate-spin" />
      ) : (
        <Save size={16} />
      )}

      <span className="hidden sm:inline">
        {isSaving ? "Saving..." : "Save"}
      </span>
    </button>
  );
}
