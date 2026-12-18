"use client";

import { useEffect, useRef, useState } from "react";

import { useSession, signOut } from "next-auth/react";

import { ChevronsUpDown, LogOut, Loader2 } from "lucide-react";
import { hasUnsavedChanges } from "@/src/lib/canvasAutosave";

interface UserProfileProps {
  collapsed?: boolean;
}

export default function UserProfile({ collapsed = false }: UserProfileProps) {
  const { data: session } = useSession();

  const [open, setOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);

      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  if (!session?.user) return null;

  const name = session.user.name || "Researcher";
  const email = session.user.email || "";

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  const handleSignOut = async () => {
    if (isSigningOut) return;

    setIsSigningOut(true);
    setError("");

    try {
      if (hasUnsavedChanges()) {
        const confirmed = window.confirm(
          "You have unsaved changes. Are you sure you want to sign out?"
        );

        if (!confirmed) return;
      }
      await signOut({
        redirect: false,
      });

      window.location.assign("/login");
    } catch {
      setError("Unable to sign out. Try again.");
      setIsSigningOut(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative shrink-0 border-t border-border p-2.5"
    >
      {open && (
        <div
          className={`absolute bottom-full z-50 mb-2 w-[220px] rounded-xl border border-border bg-card p-1.5 shadow-lg ${
            collapsed ? "left-2" : "left-2.5"
          }`}
        >
          <div className="border-b border-border px-3 py-2.5">
            <p className="truncate text-xs font-semibold text-foreground">
              {name}
            </p>

            <p className="mt-1 truncate text-[11px] text-muted-foreground">
              {email}
            </p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2.5 text-left text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
          >
            {isSigningOut ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <LogOut size={15} />
            )}

            {isSigningOut ? "Signing out..." : "Sign out"}
          </button>

          {error && (
            <p role="alert" className="px-3 py-2 text-[11px] text-red-600">
              {error}
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-label="User profile"
        aria-expanded={open}
        title={collapsed ? name : undefined}
        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-muted ${
          collapsed ? "justify-center" : ""
        }`}
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">
          {initials}
        </div>

        {!collapsed && (
          <>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">
                {name}
              </p>

              <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                {email}
              </p>
            </div>

            <ChevronsUpDown
              size={13}
              className="shrink-0 text-muted-foreground"
            />
          </>
        )}
      </button>
    </div>
  );
}
