import { create } from "zustand";

import { useCanvasStore, type CanvasSession } from "@/src/store/canvasStore";

import { serializeGraph } from "@/src/lib/graphSerializer";

export type SaveStatus = "saved" | "unsaved" | "saving" | "error";

interface AutosaveState {
  statuses: Record<string, SaveStatus>;

  setStatus: (id: string, status: SaveStatus) => void;

  removeStatus: (id: string) => void;
}

export const useAutosaveStore = create<AutosaveState>((set) => ({
  statuses: {},

  setStatus: (id, status) => {
    set((state) => ({
      statuses: {
        ...state.statuses,
        [id]: status,
      },
    }));
  },

  removeStatus: (id) => {
    set((state) => {
      const statuses = { ...state.statuses };

      delete statuses[id];

      return { statuses };
    });
  },
}));

const AUTOSAVE_DELAY = 1000;

const timers = new Map<string, ReturnType<typeof setTimeout>>();

const savedSnapshots = new Map<string, string>();

const savingWorkspaces = new Set<string>();
const pendingSaves = new Map<string, Promise<void>>();

let running = false;

function getCanvas(id: string) {
  return useCanvasStore.getState().canvases.find((canvas) => canvas.id === id);
}

function getSnapshot(canvas: CanvasSession) {
  const graph = serializeGraph(canvas.nodes, canvas.edges);

  return JSON.stringify(graph);
}

function setStatus(id: string, status: SaveStatus) {
  useAutosaveStore.getState().setStatus(id, status);
}

function clearTimer(id: string) {
  const timer = timers.get(id);

  if (timer !== undefined) {
    clearTimeout(timer);
    timers.delete(id);
  }
}

function scheduleSave(id: string) {
  clearTimer(id);

  if (!running) return;

  const timer = setTimeout(() => {
    timers.delete(id);

    void savePendingWorkspace(id);
  }, AUTOSAVE_DELAY);

  timers.set(id, timer);
}

async function executeWorkspaceSave(id: string) {
  clearTimer(id);

  if (savingWorkspaces.has(id)) return;

  const canvas = getCanvas(id);

  if (!canvas) return;

  const snapshot = getSnapshot(canvas);

  if (savedSnapshots.get(id) === snapshot) {
    setStatus(id, "saved");
    return;
  }

  savingWorkspaces.add(id);

  setStatus(id, "saving");

  try {
    await useCanvasStore.getState().saveCanvas(id);

    const latestCanvas = getCanvas(id);

    if (!latestCanvas) return;

    savedSnapshots.set(id, snapshot);

    const latestSnapshot = getSnapshot(latestCanvas);

    if (latestSnapshot === snapshot) {
      setStatus(id, "saved");
    } else {
      setStatus(id, "unsaved");

      scheduleSave(id);
    }
  } catch (error) {
    console.error("Autosave failed:", error);

    if (getCanvas(id)) {
      clearTimer(id);

      setStatus(id, "error");
    }
  } finally {
    savingWorkspaces.delete(id);
  }
}

export function savePendingWorkspace(id: string): Promise<void> {
  const pending = pendingSaves.get(id);

  if (pending) return pending;

  const request = Promise.resolve()
    .then(() => executeWorkspaceSave(id))
    .finally(() => {
      pendingSaves.delete(id);
    });

  pendingSaves.set(id, request);

  return request;
}

export function hasUnsavedChanges() {
  const { canvases } = useCanvasStore.getState();

  return canvases.some((canvas) => {
    return (
      savingWorkspaces.has(canvas.id) ||
      savedSnapshots.get(canvas.id) !== getSnapshot(canvas)
    );
  });
}

export function startCanvasAutosave() {
  running = true;

  const { canvases } = useCanvasStore.getState();

  for (const canvas of canvases) {
    if (!savedSnapshots.has(canvas.id)) {
      savedSnapshots.set(canvas.id, getSnapshot(canvas));

      setStatus(canvas.id, "saved");
    } else if (savedSnapshots.get(canvas.id) !== getSnapshot(canvas)) {
      setStatus(canvas.id, "unsaved");

      scheduleSave(canvas.id);
    }
  }

  const unsubscribe = useCanvasStore.subscribe((state, previousState) => {
    if (state.canvases === previousState.canvases) {
      return;
    }

    const previousCanvases = new Map(
      previousState.canvases.map((canvas) => [canvas.id, canvas])
    );

    const currentIds = new Set(state.canvases.map((canvas) => canvas.id));

    for (const previousCanvas of previousState.canvases) {
      if (!currentIds.has(previousCanvas.id)) {
        clearTimer(previousCanvas.id);

        savedSnapshots.delete(previousCanvas.id);

        useAutosaveStore.getState().removeStatus(previousCanvas.id);
      }
    }

    for (const canvas of state.canvases) {
      const previousCanvas = previousCanvases.get(canvas.id);

      if (!previousCanvas) {
        savedSnapshots.set(canvas.id, getSnapshot(canvas));

        setStatus(canvas.id, "saved");

        continue;
      }

      if (
        canvas.nodes === previousCanvas.nodes &&
        canvas.edges === previousCanvas.edges
      ) {
        continue;
      }

      const previousSnapshot = getSnapshot(previousCanvas);

      const currentSnapshot = getSnapshot(canvas);

      if (previousSnapshot === currentSnapshot) {
        continue;
      }

      if (savingWorkspaces.has(canvas.id)) {
        continue;
      }

      if (savedSnapshots.get(canvas.id) === currentSnapshot) {
        clearTimer(canvas.id);

        setStatus(canvas.id, "saved");

        continue;
      }

      setStatus(canvas.id, "unsaved");

      scheduleSave(canvas.id);
    }
  });

  return () => {
    running = false;

    unsubscribe();

    for (const timer of timers.values()) {
      clearTimeout(timer);
    }

    timers.clear();
  };
}

let unloadWarningDisabled = false;

export function setUnloadWarningDisabled(disabled: boolean) {
  unloadWarningDisabled = disabled;
}

export function shouldWarnBeforeUnload() {
  return !unloadWarningDisabled && hasUnsavedChanges();
}
