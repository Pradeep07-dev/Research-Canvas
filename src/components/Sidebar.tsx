"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  LayoutGrid,
  Plus,
  Search,
  X,
  Library,
} from "lucide-react";
import toast from "react-hot-toast";

import AppLogo from "./ui/AppLogo";
import InputDialog from "./ui/InputDialog";
import UserProfile from "@/src/components/UserProfile";
import { useCanvasStore } from "@/src/store/canvasStore";

const navItems = [
  {
    label: "Overview",
    href: "/workspaces",
    icon: LayoutGrid,
  },
  {
    label: "Paper Library",
    href: "/paper-library",
    icon: Library,
  },
];

interface SidebarProps {
  onSearchOpen?: () => void;
  onNavigate?: () => void;
  onClose?: () => void;
  isMobile?: boolean;
}

const iconButtonClass =
  "inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary";

export default function Sidebar({
  onSearchOpen,
  onNavigate,
  onClose,
  isMobile = false,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [showCreateDialog, setShowCreateDialog] = useState(false);

  const canvases = useCanvasStore((state) => state.canvases);

  const activeCanvasId = useCanvasStore((state) => state.activeCanvasId);

  const switchCanvas = useCanvasStore((state) => state.switchCanvas);

  const createCanvas = useCanvasStore((state) => state.createCanvas);

  const sidebarCollapsed = useCanvasStore((state) => state.sidebarCollapsed);

  const setSidebarCollapsed = useCanvasStore(
    (state) => state.setSidebarCollapsed
  );

  const collapsed = !isMobile && sidebarCollapsed;

  const handleOpenWorkspace = (id: string) => {
    switchCanvas(id);
    router.push("/");
    onNavigate?.();
  };

  const handleCreateWorkspace = async (title: string) => {
    const id = await createCanvas(title.trim());

    setShowCreateDialog(false);

    toast.success("Workspace created");

    handleOpenWorkspace(id);
  };

  return (
    <>
      <aside
        className={`
          flex h-full min-h-0 shrink-0 flex-col
          overflow-hidden border-r border-border bg-card
          transition-[width] duration-200 ease-in-out
          ${
            isMobile
              ? "w-[280px] max-w-[85vw]"
              : collapsed
              ? "w-16"
              : "w-[260px]"
          }
        `}
      >
        <div
          className={`
            flex shrink-0 items-center border-b border-border
            ${collapsed ? "flex-col gap-3 px-2 py-4" : "gap-2 px-3 py-4"}
          `}
        >
          <Link
            href="/workspaces"
            onClick={onNavigate}
            className={`
              flex min-w-0 items-center gap-2.5
              ${collapsed ? "justify-center" : "flex-1"}
            `}
            aria-label="Research Canvas home"
          >
            <AppLogo size={32} />

            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-tight text-foreground">
                  Research Canvas
                </p>

                <p className="truncate text-[11px] text-muted-foreground">
                  Research workspace
                </p>
              </div>
            )}
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={onClose}
              className={`${iconButtonClass} size-11`}
              aria-label="Close navigation"
            >
              <X size={20} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className={`${iconButtonClass} border border-border bg-background`}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
            >
              {collapsed ? (
                <PanelLeftOpen size={17} />
              ) : (
                <PanelLeftClose size={17} />
              )}
            </button>
          )}
        </div>

        <div className="shrink-0 px-3 py-3">
          <button
            type="button"
            onClick={onSearchOpen}
            aria-label="Search research"
            className={`
              flex min-h-10 w-full cursor-pointer items-center gap-2
              rounded-lg border border-border bg-background
              text-muted-foreground transition-colors
              hover:bg-muted
              ${collapsed ? "justify-center" : "px-3"}
            `}
          >
            <Search size={16} className="shrink-0" />

            {!collapsed && (
              <>
                <span className="flex-1 truncate text-left text-xs">
                  Search anything...
                </span>

                <kbd className="hidden rounded border border-border px-1.5 py-0.5 text-[10px] md:inline-block">
                  ⌘K
                </kbd>
              </>
            )}
          </button>
        </div>

        <nav
          aria-label="Main navigation"
          className="min-h-0 flex-1 overflow-y-auto px-2 pb-4 scrollbar-thin"
        >
          <div className="mb-4">
            {!collapsed && (
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Workspace
              </p>
            )}

            {navItems.map((item) => {
              const active = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  aria-label={item.label}
                  title={collapsed ? item.label : undefined}
                  className={`
                    mb-1 flex min-h-11 items-center gap-3
                    rounded-lg px-3 text-[13px]
                    transition-colors
                    ${collapsed ? "justify-center" : ""}
                    ${
                      active
                        ? "bg-primary/10 font-medium text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }
                  `}
                >
                  <item.icon size={18} className="shrink-0" />

                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>

          <section
            aria-label="My workspaces"
            className="border-t border-border pt-3"
          >
            <div
              className={`
                mb-2 flex items-center
                ${collapsed ? "justify-center" : "justify-between px-3"}
              `}
            >
              {!collapsed && (
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  My workspaces
                </p>
              )}

              <button
                type="button"
                onClick={() => setShowCreateDialog(true)}
                className={`${iconButtonClass} size-7`}
                aria-label="Create workspace"
                title="New workspace"
              >
                <Plus size={16} />
              </button>
            </div>

            {canvases.length === 0 && !collapsed && (
              <p className="px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                No workspaces yet. Create one to start organizing your research.
              </p>
            )}

            <div className="space-y-1">
              {canvases.map((canvas) => {
                const active = pathname === "/" && activeCanvasId === canvas.id;

                return (
                  <button
                    key={canvas.id}
                    type="button"
                    onClick={() => handleOpenWorkspace(canvas.id)}
                    aria-current={active ? "page" : undefined}
                    aria-label={`Open ${canvas.title}`}
                    title={canvas.title}
                    className={`
                      flex min-h-10 w-full cursor-pointer items-center
                      gap-2.5 rounded-lg px-3 text-left text-[13px]
                      transition-colors
                      ${collapsed ? "justify-center" : ""}
                      ${
                        active
                          ? "bg-primary/10 font-medium text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }
                    `}
                  >
                    <Network size={16} className="shrink-0" />

                    {!collapsed && (
                      <span className="min-w-0 flex-1 truncate">
                        {canvas.title}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </nav>

        {!collapsed && (
          <div className="shrink-0 border-t border-border px-4 py-3">
            <p className="text-[11px] text-muted-foreground">
              Research Canvas
              <span className="ml-1.5 font-medium text-primary">V2</span>
            </p>
          </div>
        )}

        <UserProfile collapsed={collapsed} />
      </aside>

      <InputDialog
        open={showCreateDialog}
        title="New workspace"
        description="Create a workspace to organize your research."
        label="Workspace name"
        placeholder="e.g. LLM Architecture Research"
        confirmLabel="Create workspace"
        onClose={() => setShowCreateDialog(false)}
        onConfirm={handleCreateWorkspace}
      />
    </>
  );
}
