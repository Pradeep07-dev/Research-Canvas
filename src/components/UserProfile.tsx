"use client";

import { useEffect, useRef, useState } from "react";

import { signOut, useSession } from "next-auth/react";

import { ChevronsUpDown, LogOut, Loader2 } from "lucide-react";

import toast from "react-hot-toast";

import ConfirmDialog from "@/src/components/ui/ConfirmDialog";

import { useCanvasStore } from "@/src/store/canvasStore";

import {
  hasUnsavedChanges,
  savePendingWorkspace,
  setUnloadWarningDisabled,
} from "@/src/lib/canvasAutosave";

interface UserProfileProps {
  collapsed?: boolean;
}

export default function UserProfile({ collapsed = false }: UserProfileProps) {
  const { data: session } = useSession();

  const [open, setOpen] = useState(false);

  const [isSigningOut, setIsSigningOut] = useState(false);

  const [showSignOutDialog, setShowSignOutDialog] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const signingOutRef = useRef(false);

  const name = session?.user?.name || "Researcher";
  const email = session?.user?.email || "";

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);

      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const performSignOut = async () => {
    setUnloadWarningDisabled(true);

    try {
      await signOut({ redirect: false });

      window.location.assign("/login");
    } catch (error) {
      setUnloadWarningDisabled(false);

      throw error;
    }
  };

  const handleSignOut = async () => {
    if (signingOutRef.current) return;

    signingOutRef.current = true;
    setIsSigningOut(true);
    setOpen(false);

    try {
      if (hasUnsavedChanges()) {
        const { canvases } = useCanvasStore.getState();

        await Promise.all(
          canvases.map((canvas) => savePendingWorkspace(canvas.id))
        );
      }

      if (hasUnsavedChanges()) {
        setShowSignOutDialog(true);
        return;
      }

      await performSignOut();
    } catch (error) {
      console.error("Sign out failed:", error);

      toast.error("Unable to sign out. Please try again.");
    } finally {
      signingOutRef.current = false;
      setIsSigningOut(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      {open && (
        <div
          className={`absolute z-50 mb-2 w-60 overflow-hidden rounded-xl border border-border bg-card shadow-xl ${
            collapsed ? "bottom-0 left-full ml-2" : "bottom-full left-0"
          }`}
        >
          <div className="border-b border-border px-3 py-3">
            <p className="truncate text-[13px] font-semibold text-foreground">
              {name}
            </p>

            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {email}
            </p>
          </div>

          <div className="p-1.5">
            <button
              type="button"
              disabled={isSigningOut}
              onClick={() => void handleSignOut()}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
            >
              <LogOut size={15} />
              Sign out
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        title={collapsed ? name : undefined}
        aria-label="Account menu"
        aria-expanded={open}
        disabled={isSigningOut}
        onClick={() => setOpen((previous) => !previous)}
        className={`flex w-full cursor-pointer items-center rounded-lg transition-colors hover:bg-muted disabled:cursor-wait disabled:opacity-70 ${
          collapsed ? "justify-center p-1.5" : "gap-2.5 px-2 py-2"
        }`}
      >
        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
          {isSigningOut ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            initials
          )}
        </div>

        {!collapsed && (
          <>
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-xs font-semibold text-foreground">
                {name}
              </p>

              <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                {isSigningOut ? "Signing out..." : email}
              </p>
            </div>

            <ChevronsUpDown
              size={14}
              className="shrink-0 text-muted-foreground"
            />
          </>
        )}
      </button>

      <ConfirmDialog
        open={showSignOutDialog}
        title="Sign out with unsaved changes?"
        description="Some of your research changes could not be saved or are still being saved. Signing out now may cause you to lose those changes."
        confirmLabel="Sign out anyway"
        cancelLabel="Stay here"
        onClose={() => setShowSignOutDialog(false)}
        onConfirm={performSignOut}
      />
    </div>
  );
}
