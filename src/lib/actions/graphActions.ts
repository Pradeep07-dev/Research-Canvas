"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { auth } from "@/src/auth";
import { db } from "@/src/db";

import { workspaces, researchNodes, researchEdges } from "@/src/db/schema";

import { workspaceGraphSchema } from "@/src/lib/validations/graph";

const workspaceIdSchema = z.string().uuid();

async function requireUserId() {
  const session = await auth();

  if (!session?.user?.id) {
    throw new Error("Authentication required");
  }

  return session.user.id;
}

export async function saveWorkspaceGraph(workspaceId: string, graph: unknown) {
  const userId = await requireUserId();

  const validId = workspaceIdSchema.parse(workspaceId);

  const { nodes, edges } = workspaceGraphSchema.parse(graph);

  return db.transaction(async (tx) => {
    const [workspace] = await tx
      .select({
        id: workspaces.id,
      })
      .from(workspaces)
      .where(and(eq(workspaces.id, validId), eq(workspaces.userId, userId)))
      .for("update")
      .limit(1);

    if (!workspace) {
      throw new Error("Workspace not found");
    }

    await tx
      .delete(researchEdges)
      .where(eq(researchEdges.workspaceId, validId));

    await tx
      .delete(researchNodes)
      .where(eq(researchNodes.workspaceId, validId));

    if (nodes.length > 0) {
      await tx.insert(researchNodes).values(
        nodes.map((node) => ({
          id: node.id,
          workspaceId: validId,
          type: node.type,
          position: node.position,
          data: node.data,
        }))
      );
    }

    if (edges.length > 0) {
      await tx.insert(researchEdges).values(
        edges.map((edge) => ({
          id: edge.id,
          workspaceId: validId,
          source: edge.source,
          target: edge.target,
          sourceHandle: edge.sourceHandle,
          targetHandle: edge.targetHandle,
          type: edge.type,
          data: edge.data ?? null,
        }))
      );
    }

    const updatedAt = new Date();

    await tx
      .update(workspaces)
      .set({ updatedAt })
      .where(eq(workspaces.id, validId));

    return {
      workspaceId: validId,
      updatedAt,
    };
  });
}
