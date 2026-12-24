"use client";

import { useEffect } from "react";

import {
  startCanvasAutosave,
  shouldWarnBeforeUnload,
} from "@/src/lib/canvasAutosave";

export default function CanvasAutosave() {
  useEffect(() => {
    const stopAutosave = startCanvasAutosave();

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!shouldWarnBeforeUnload()) return;

      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      stopAutosave();

      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  return null;
}
