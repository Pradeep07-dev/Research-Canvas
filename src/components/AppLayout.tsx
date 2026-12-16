"use client";

import { useState, useEffect, useRef } from "react";
import Sidebar from "./Sidebar";
import GlobalSearch from "./GlobalSearch";
import AppLogo from "./ui/AppLogo";
import { Toaster } from "react-hot-toast";
import { PanelLeftOpen, Search } from "lucide-react";

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const handleSearchOpen = () => {
    setMobileSidebarOpen(false);
    setSearchOpen(true);
  };

  const closeMobileSidebar = () => {
    setMobileSidebarOpen(false);
    menuButtonRef.current?.focus();
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMobileSidebarOpen(false);
        setSearchOpen((prev) => !prev);
      }
    };

    document.addEventListener("keydown", handler);

    return () => {
      document.removeEventListener("keydown", handler);
    };
  }, []);

  useEffect(() => {
    if (!mobileSidebarOpen) return;

    drawerRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileSidebarOpen(false);
        menuButtonRef.current?.focus();
      }

      if (e.key === "Tab") {
        const elements = drawerRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex="0"]'
        );

        if (!elements?.length) return;

        const first = elements[0];
        const last = elements[elements.length - 1];

        if (
          e.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === drawerRef.current)
        ) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const mediaQuery = window.matchMedia("(min-width: 768px)");

    const handleResize = () => {
      if (mediaQuery.matches) {
        setMobileSidebarOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    mediaQuery.addEventListener("change", handleResize);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      mediaQuery.removeEventListener("change", handleResize);
    };
  }, [mobileSidebarOpen]);

  return (
    <div className="relative flex h-dvh w-full min-w-0 overflow-hidden bg-background">
      <div className="hidden h-full shrink-0 md:block">
        <Sidebar onSearchOpen={handleSearchOpen} />
      </div>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
            onClick={closeMobileSidebar}
            aria-hidden="true"
          />

          <div
            ref={drawerRef}
            id="mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            tabIndex={-1}
            className="absolute inset-y-0 left-0 h-dvh outline-none shadow-xl"
          >
            <Sidebar
              isMobile
              onSearchOpen={handleSearchOpen}
              onNavigate={() => setMobileSidebarOpen(false)}
              onClose={closeMobileSidebar}
            />
          </div>
        </div>
      )}

      <main
        inert={mobileSidebarOpen}
        className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
      >
        <header className="flex min-h-16 shrink-0 items-center gap-3 border-b border-border bg-card px-3 md:hidden">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileSidebarOpen}
            aria-controls={mobileSidebarOpen ? "mobile-navigation" : undefined}
            className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <PanelLeftOpen size={20} />
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-2">
            <AppLogo size={28} />

            <span className="truncate text-sm font-semibold tracking-tight text-foreground">
              Research Canvas
            </span>
          </div>

          <button
            type="button"
            onClick={handleSearchOpen}
            aria-label="Search research"
            className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted"
          >
            <Search size={20} />
          </button>
        </header>

        <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
          {children}
        </div>
      </main>

      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />

      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "var(--card)",
            color: "var(--foreground)",
            border: "1px solid var(--border)",
            fontSize: "13px",
            borderRadius: "10px",
          },
        }}
      />
    </div>
  );
}
