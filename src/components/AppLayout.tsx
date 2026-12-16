"use client";

import { useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import GlobalSearch from "./GlobalSearch";
import { Toaster } from "react-hot-toast";
import { Menu } from "lucide-react";

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };

    document.addEventListener("keydown", handler);

    return () => {
      document.removeEventListener("keydown", handler);
    };
  }, []);

  const handleSearchOpen = () => {
    setSearchOpen(true);
    setMobileSidebarOpen(false);
  };

  return (
    <div className="relative flex h-dvh w-full min-w-0 overflow-hidden bg-background">
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div
        className={`
          fixed inset-y-0 left-0 z-40
          h-dvh shrink-0
          transition-transform duration-300 ease-in-out
          md:relative md:z-auto md:h-full
          ${
            mobileSidebarOpen
              ? "translate-x-0"
              : "-translate-x-full md:translate-x-0"
          }
        `}
      >
        <Sidebar onSearchOpen={handleSearchOpen} />
      </div>

      <main className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex min-h-14 shrink-0 items-center gap-2 border-b border-border bg-card px-3 md:hidden">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileSidebarOpen}
            className="flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted"
          >
            <Menu size={20} />
          </button>

          <span className="min-w-0 truncate text-sm font-semibold text-foreground">
            Research Canvas
          </span>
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
