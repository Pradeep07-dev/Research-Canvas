import { Suspense } from "react";
import AIWorkspaceScreen from "@/src/app/(workspace)/ai-workspace/components/AIWorkSpaceScreen";

async function AIWorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const initialQuestion = params?.q ? decodeURIComponent(params.q) : undefined;

  return <AIWorkspaceScreen initialQuestion={initialQuestion} />;
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center text-muted-foreground text-sm">
          Loading AI Workspace...
        </div>
      }
    >
      <AIWorkspacePage searchParams={searchParams} />
    </Suspense>
  );
}
