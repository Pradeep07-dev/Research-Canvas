"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Network,
  Sparkles,
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
  Layers,
  Plus,
  Search,
  X,
} from "lucide-react";
import AppLogo from "./ui/AppLogo";
import { useCanvasStore } from "@/src/store/canvasStore";
import UserProfile from "@/src/components/UserProfile";

const navItems = [
  {
    label: "Research Canvas",
    href: "/",
    icon: Network,
  },
  {
    label: "AI Workspace",
    href: "/ai-workspace",
    icon: Sparkles,
  },
  {
    label: "Research Sessions",
    href: "/research-sessions",
    icon: Layers,
  },
];

interface SidebarProps {
  onSearchOpen?: () => void;
  onNavigate?: () => void;
  onClose?: () => void;
  isMobile?: boolean;
}

const iconButtonClass =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary";

export default function Sidebar({
  onSearchOpen,
  onNavigate,
  onClose,
  isMobile = false,
}: SidebarProps) {
  const pathname = usePathname();

  const [showAddPaper, setShowAddPaper] = useState(false);
  const [newPaperTitle, setNewPaperTitle] = useState("");
  const [newPaperYear, setNewPaperYear] = useState("");

  const {
    recentPapers,
    addRecentPaper,
    removeRecentPaper,
    sidebarCollapsed,
    setSidebarCollapsed,
  } = useCanvasStore();

  const collapsed = !isMobile && sidebarCollapsed;

  const handleAddPaper = () => {
    const title = newPaperTitle.trim();

    if (!title) return;

    const year = parseInt(newPaperYear, 10) || new Date().getFullYear();

    addRecentPaper({
      id: `rp-${Date.now()}`,
      title,
      year,
    });

    setNewPaperTitle("");
    setNewPaperYear("");
    setShowAddPaper(false);
  };

  return (
    <aside
      className={`
        flex h-full min-h-0 shrink-0 flex-col
        overflow-hidden border-r border-border bg-card
        transition-[width] duration-200 ease-in-out
        ${
          isMobile ? "w-[280px] max-w-[85vw]" : collapsed ? "w-16" : "w-[260px]"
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
          href="/"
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
            flex min-h-10 w-full items-center gap-2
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
        className="min-h-0 flex-1 overflow-y-auto px-2 pb-4"
      >
        <div className="mb-5">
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

        {!collapsed && (
          <section className="border-t border-border pt-3">
            <div className="mb-2 flex items-center justify-between px-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Recent papers
              </p>

              <button
                type="button"
                onClick={() => setShowAddPaper((prev) => !prev)}
                className={iconButtonClass}
                aria-label="Add recent paper"
                aria-expanded={showAddPaper}
                title="Add paper"
              >
                <Plus size={16} />
              </button>
            </div>

            {showAddPaper && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddPaper();
                }}
                className="mx-2 mb-3 space-y-2 rounded-lg border border-border bg-background p-3"
              >
                <input
                  autoFocus
                  required
                  aria-label="Paper title"
                  value={newPaperTitle}
                  onChange={(e) => setNewPaperTitle(e.target.value)}
                  placeholder="Paper title"
                  className="h-10 w-full rounded-md border border-border bg-card px-3 text-base outline-none focus:border-primary md:text-xs"
                />

                <input
                  type="number"
                  aria-label="Publication year"
                  value={newPaperYear}
                  onChange={(e) => setNewPaperYear(e.target.value)}
                  placeholder="Publication year"
                  className="h-10 w-full rounded-md border border-border bg-card px-3 text-base outline-none focus:border-primary md:text-xs"
                />

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddPaper(false)}
                    className="min-h-10 flex-1 rounded-md border border-border text-xs font-medium hover:bg-muted"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={!newPaperTitle.trim()}
                    className="min-h-10 flex-1 rounded-md bg-primary text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    Add paper
                  </button>
                </div>
              </form>
            )}

            {recentPapers.length === 0 ? (
              <p className="px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                No recent papers yet.
              </p>
            ) : (
              recentPapers.map((paper) => (
                <div
                  key={paper.id}
                  className="group flex min-h-12 items-center gap-2 rounded-lg px-3 py-2 hover:bg-muted"
                >
                  <BookOpen
                    size={15}
                    className="shrink-0 text-muted-foreground"
                  />

                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-xs font-medium text-foreground"
                      title={paper.title}
                    >
                      {paper.title}
                    </p>

                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {paper.year}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeRecentPaper(paper.id)}
                    aria-label={`Remove ${paper.title}`}
                    title="Remove paper"
                    className="flex size-10 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-red-500 md:size-8"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))
            )}
          </section>
        )}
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
  );
}
