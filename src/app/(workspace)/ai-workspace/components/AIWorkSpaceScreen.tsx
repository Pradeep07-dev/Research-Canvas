"use client";

import { useState } from "react";
import { FileText, MessageSquare, Sparkles } from "lucide-react";
import PaperContextPanel from "./PaperContextPanel";
import ChatPanel from "./ChatPanel";
import InsightsSidebar from "./InsightsSidebar";

interface AIWorkspaceScreenProps {
  initialQuestion?: string;
}

type WorkspaceTab = "context" | "chat" | "insights";

const tabs = [
  { id: "context", label: "Context", icon: FileText },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "insights", label: "Insights", icon: Sparkles },
] as const;

export default function AIWorkspaceScreen({
  initialQuestion,
}: AIWorkspaceScreenProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("chat");

  const [selectedPaperIds, setSelectedPaperIds] = useState<string[]>([
    "paper-001",
    "paper-003",
    "paper-004",
  ]);

  const togglePaper = (id: string) => {
    setSelectedPaperIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-background">
      <div className="shrink-0 border-b border-border bg-card px-3 py-2 xl:hidden">
        <div className="flex gap-1 rounded-lg bg-muted p-1">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-pressed={activeTab === id}
              className={`flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md px-2 py-2.5 text-xs font-medium transition-colors ${
                activeTab === id
                  ? "bg-card text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
        <aside
          className={`min-h-0 w-full shrink-0 overflow-y-auto scrollbar-thin xl:block xl:w-64 xl:border-r xl:border-border ${
            activeTab === "context" ? "block" : "hidden"
          }`}
        >
          <PaperContextPanel
            selectedIds={selectedPaperIds}
            onToggle={togglePaper}
          />
        </aside>

        <main
          className={`min-h-0 min-w-0 flex-1 flex-col overflow-hidden xl:flex ${
            activeTab === "chat" ? "flex" : "hidden"
          }`}
        >
          <ChatPanel
            selectedPaperIds={selectedPaperIds}
            initialQuestion={initialQuestion}
          />
        </main>

        <aside
          className={`min-h-0 w-full shrink-0 overflow-y-auto scrollbar-thin xl:block xl:w-72 xl:border-l xl:border-border ${
            activeTab === "insights" ? "block" : "hidden"
          }`}
        >
          <InsightsSidebar />
        </aside>
      </div>
    </div>
  );
}
