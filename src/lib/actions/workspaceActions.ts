"use server";

import { and, eq, desc } from "drizzle-orm";
import { z } from "zod";

import { auth } from "@/src/auth";
import { db } from "@/src/db";
import { workspaces } from "@/src/db/schema";

const titleSchema = z.string().trim().min(1).max(100);
const workspaceIdSchema = z.string().uuid();

async function requireUserId() {
  const session = await auth();

  if (!session?.user?.id) {
    throw new Error("Authentication required");
  }

  return session.user.id;
}

export async function getWorkspaces() {
  const userId = await requireUserId();

  return db
    .select()
    .from(workspaces)
    .where(eq(workspaces.userId, userId))
    .orderBy(desc(workspaces.updatedAt));
}

export async function createWorkspace(title: string) {
  const userId = await requireUserId();

  const validTitle = titleSchema.parse(title);

  const [workspace] = await db
    .insert(workspaces)
    .values({
      userId,
      title: validTitle,
    })
    .returning();

  return workspace;
}

export async function renameWorkspace(workspaceId: string, title: string) {
  const userId = await requireUserId();

  const validId = workspaceIdSchema.parse(workspaceId);
  const validTitle = titleSchema.parse(title);

  const [workspace] = await db
    .update(workspaces)
    .set({
      title: validTitle,
      updatedAt: new Date(),
    })
    .where(and(eq(workspaces.id, validId), eq(workspaces.userId, userId)))
    .returning();

  if (!workspace) {
    throw new Error("Workspace not found");
  }

  return workspace;
}

export async function deleteWorkspace(workspaceId: string) {
  const userId = await requireUserId();

  const validId = workspaceIdSchema.parse(workspaceId);

  const [deletedWorkspace] = await db
    .delete(workspaces)
    .where(and(eq(workspaces.id, validId), eq(workspaces.userId, userId)))
    .returning({
      id: workspaces.id,
    });

  if (!deletedWorkspace) {
    throw new Error("Workspace not found");
  }

  return deletedWorkspace.id;
}
