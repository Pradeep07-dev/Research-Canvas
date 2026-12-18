"use server";

import { and, eq, desc, inArray } from "drizzle-orm";
import { z } from "zod";

import { auth } from "@/src/auth";
import { db } from "@/src/db";

import { workspaces, researchNodes, researchEdges } from "@/src/db/schema";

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

  return db.transaction(
    async (tx) => {
      const userWorkspaces = await tx
        .select()
        .from(workspaces)
        .where(eq(workspaces.userId, userId))
        .orderBy(desc(workspaces.updatedAt));

      if (userWorkspaces.length === 0) {
        return [];
      }

      const workspaceIds = userWorkspaces.map((workspace) => workspace.id);

      const nodes = await tx
        .select()
        .from(researchNodes)
        .where(inArray(researchNodes.workspaceId, workspaceIds));

      const edges = await tx
        .select()
        .from(researchEdges)
        .where(inArray(researchEdges.workspaceId, workspaceIds));

      const nodesByWorkspace = new Map<string, typeof nodes>();

      const edgesByWorkspace = new Map<string, typeof edges>();

      for (const node of nodes) {
        const existing = nodesByWorkspace.get(node.workspaceId) ?? [];

        existing.push(node);

        nodesByWorkspace.set(node.workspaceId, existing);
      }

      for (const edge of edges) {
        const existing = edgesByWorkspace.get(edge.workspaceId) ?? [];

        existing.push(edge);

        edgesByWorkspace.set(edge.workspaceId, existing);
      }

      return userWorkspaces.map((workspace) => ({
        ...workspace,

        nodes: nodesByWorkspace.get(workspace.id) ?? [],

        edges: edgesByWorkspace.get(workspace.id) ?? [],
      }));
    },
    {
      isolationLevel: "repeatable read",
      accessMode: "read only",
    }
  );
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
