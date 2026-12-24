import { z } from "zod";

const nodeIdSchema = z.string().min(1).max(255);

const paperSchema = z.object({
  id: nodeIdSchema,
  title: z.string().max(500),
  authors: z.array(z.string()),
  year: z.number().int(),
  venue: z.string(),
  abstract: z.string(),
  tags: z.array(z.string()),
  citations: z.number().int().nonnegative(),
  aiSummary: z.string(),
  source: z.enum(["openalex", "pdf", "manual"]).optional(),
  sourceUrl: z.string().max(2048).optional(),
  fullText: z.string().max(60000).optional(),
  fileName: z.string().max(255).optional(),
  pageCount: z.number().int().positive().optional(),
  textTruncated: z.boolean().optional(),

  status: z.enum([
    "unread",
    "reviewing",
    "annotated",
    "connected",
    "synthesized",
  ]),
});

const insightSchema = z.object({
  id: nodeIdSchema,
  content: z.string(),
  sourceIds: z.array(z.string()),

  type: z.enum(["synthesis", "contradiction", "gap", "theme"]),

  confidence: z.number().min(0).max(1),
});

const questionSchema = z.object({
  id: nodeIdSchema,
  text: z.string(),
  relatedPaperIds: z.array(z.string()),
  answered: z.boolean(),
  answer: z.string().optional(),
});

const noteSchema = z.object({
  id: nodeIdSchema,
  content: z.string(),
  color: z.string(),
});

const clusterSchema = z.object({
  id: nodeIdSchema,
  label: z.string(),
  paperCount: z.number().int().nonnegative(),
  theme: z.string(),
});

export const researchNodeDataSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("paper"),
    paper: paperSchema,
  }),

  z.object({
    type: z.literal("insight"),
    insight: insightSchema,
  }),

  z.object({
    type: z.literal("question"),
    question: questionSchema,
  }),

  z.object({
    type: z.literal("note"),
    note: noteSchema,
  }),

  z.object({
    type: z.literal("cluster"),
    cluster: clusterSchema,
  }),
]);

export const graphNodeSchema = z.object({
  id: nodeIdSchema,

  type: z.literal("researchNode"),

  position: z.object({
    x: z.number().finite(),
    y: z.number().finite(),
  }),

  data: researchNodeDataSchema,
});

const handleSchema = z
  .enum(["top", "right", "bottom", "left"])
  .nullable()
  .optional();

export const graphEdgeSchema = z.object({
  id: nodeIdSchema,

  source: nodeIdSchema,
  target: nodeIdSchema,

  sourceHandle: handleSchema,
  targetHandle: handleSchema,

  type: z.literal("smoothstep"),

  data: z
    .object({
      relationship: z.enum([
        "related",
        "supports",
        "contradicts",
        "investigates",
        "references",
        "groups",
      ]),
    })
    .optional(),
});

export const workspaceGraphSchema = z
  .object({
    nodes: z.array(graphNodeSchema).max(500),
    edges: z.array(graphEdgeSchema).max(2000),
  })
  .superRefine(({ nodes, edges }, ctx) => {
    const nodeIds = new Set<string>();
    const edgeIds = new Set<string>();
    const connections = new Set<string>();

    for (const node of nodes) {
      if (nodeIds.has(node.id)) {
        ctx.addIssue({
          code: "custom",
          message: "Duplicate node ID",
        });
      }

      nodeIds.add(node.id);
    }

    for (const edge of edges) {
      if (edgeIds.has(edge.id)) {
        ctx.addIssue({
          code: "custom",
          message: "Duplicate edge ID",
        });
      }

      edgeIds.add(edge.id);

      if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) {
        ctx.addIssue({
          code: "custom",
          message: "Edge references a missing node",
        });
      }

      if (edge.source === edge.target) {
        ctx.addIssue({
          code: "custom",
          message: "Self-connections are not allowed",
        });
      }

      const connectionKey = JSON.stringify([edge.source, edge.target].sort());

      if (connections.has(connectionKey)) {
        ctx.addIssue({
          code: "custom",
          message: "Duplicate connection",
        });
      }

      connections.add(connectionKey);
    }
  });

export type WorkspaceGraph = z.infer<typeof workspaceGraphSchema>;
