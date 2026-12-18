import type { ReactNode } from "react";

import { redirect } from "next/navigation";
import { SessionProvider } from "next-auth/react";

import { auth } from "@/src/auth";

import AppLayout from "@/src/components/AppLayout";
import WorkspaceInitializer from "@/src/components/WorkspaceInitializer";
import CanvasAutosave from "@/src/components/CanvasAutosave";

interface WorkspaceLayoutProps {
  children: ReactNode;
}

export default async function WorkspaceLayout({
  children,
}: WorkspaceLayoutProps) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  return (
    <SessionProvider session={session}>
      <WorkspaceInitializer key={session.user.id}>
        <CanvasAutosave />

        <AppLayout>{children}</AppLayout>
      </WorkspaceInitializer>
    </SessionProvider>
  );
}
