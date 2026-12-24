import {
  pgTable,
  text,
  timestamp,
  uuid,
  jsonb,
  primaryKey,
  index,
  foreignKey,
} from "drizzle-orm/pg-core";

import type { XYPosition } from "@xyflow/react";

import type { ResearchNodeData } from "@/src/store/canvasStore";

export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),

  name: text("name").notNull(),

  email: text("email").notNull().unique(),

  passwordHash: text("password_hash").notNull(),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),
});

export const workspaces = pgTable(
  "workspaces",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: text("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
      }),

    title: text("title").notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("workspaces_user_id_idx").on(table.userId)]
);

export const researchNodes = pgTable(
  "research_nodes",
  {
    id: text("id").notNull(),

    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, {
        onDelete: "cascade",
      }),

    type: text("type").default("researchNode").notNull(),

    position: jsonb("position").$type<XYPosition>().notNull(),

    data: jsonb("data").$type<ResearchNodeData>().notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.workspaceId, table.id],
    }),
  ]
);

export const researchEdges = pgTable(
  "research_edges",
  {
    id: text("id").notNull(),

    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, {
        onDelete: "cascade",
      }),

    source: text("source").notNull(),

    target: text("target").notNull(),

    sourceHandle: text("source_handle"),

    targetHandle: text("target_handle"),

    type: text("type").default("smoothstep").notNull(),

    data: jsonb("data").$type<Record<string, unknown>>(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.workspaceId, table.id],
    }),

    foreignKey({
      columns: [table.workspaceId, table.source],
      foreignColumns: [researchNodes.workspaceId, researchNodes.id],
      name: "research_edges_source_fk",
    }).onDelete("cascade"),

    foreignKey({
      columns: [table.workspaceId, table.target],
      foreignColumns: [researchNodes.workspaceId, researchNodes.id],
      name: "research_edges_target_fk",
    }).onDelete("cascade"),

    index("research_edges_source_idx").on(table.workspaceId, table.source),

    index("research_edges_target_idx").on(table.workspaceId, table.target),
  ]
);

export type User = typeof users.$inferSelect;

export type Workspace = typeof workspaces.$inferSelect;

export type ResearchNode = typeof researchNodes.$inferSelect;

export type ResearchEdge = typeof researchEdges.$inferSelect;
