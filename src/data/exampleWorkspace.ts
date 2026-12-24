import type { Edge } from "@xyflow/react";

import type { PaperData, ResearchFlowNode } from "@/src/store/canvasStore";

const examplePapers: PaperData[] = [
  {
    id: "arxiv:1706.03762",
    title: "Attention Is All You Need",
    authors: [
      "Ashish Vaswani",
      "Noam Shazeer",
      "Niki Parmar",
      "Jakob Uszkoreit",
      "Llion Jones",
      "Aidan N. Gomez",
      "Łukasz Kaiser",
      "Illia Polosukhin",
    ],
    year: 2017,
    venue: "NeurIPS",
    abstract:
      "The paper introduces the Transformer, a sequence modeling architecture based on attention mechanisms rather than recurrence or convolution. It evaluates the architecture on machine translation tasks and discusses its parallelization advantages.",
    tags: ["Transformers", "Attention", "Sequence modeling"],
    citations: 0,
    aiSummary: "",
    status: "annotated",
    source: "manual",
    sourceUrl: "https://arxiv.org/abs/1706.03762",
  },
  {
    id: "arxiv:1810.04805",
    title:
      "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding",
    authors: [
      "Jacob Devlin",
      "Ming-Wei Chang",
      "Kenton Lee",
      "Kristina Toutanova",
    ],
    year: 2019,
    venue: "NAACL",
    abstract:
      "BERT introduces bidirectional Transformer representations pre-trained on unlabeled text. The resulting model can be fine-tuned for different natural language understanding tasks with relatively small task-specific modifications.",
    tags: ["Transformers", "Pre-training", "Language understanding"],
    citations: 0,
    aiSummary: "",
    status: "reviewing",
    source: "manual",
    sourceUrl: "https://arxiv.org/abs/1810.04805",
  },
  {
    id: "arxiv:2005.11401",
    title: "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks",
    authors: [
      "Patrick Lewis",
      "Ethan Perez",
      "Aleksandra Piktus",
      "Fabio Petroni",
      "Vladimir Karpukhin",
      "Naman Goyal",
      "Heinrich Küttler",
      "Mike Lewis",
      "Wen-tau Yih",
      "Tim Rocktäschel",
      "Sebastian Riedel",
      "Douwe Kiela",
    ],
    year: 2020,
    venue: "NeurIPS",
    abstract:
      "The paper investigates models that combine a pre-trained sequence-to-sequence model with retrieved documents from an external knowledge collection. It evaluates retrieval-augmented generation on knowledge-intensive natural language processing tasks.",
    tags: ["Retrieval", "Generation", "External knowledge"],
    citations: 0,
    aiSummary: "",
    status: "unread",
    source: "manual",
    sourceUrl: "https://arxiv.org/abs/2005.11401",
  },
];

export const EXAMPLE_WORKSPACE_TITLE = "Example: Exploring Language Models";

export function createExampleGraph(): {
  nodes: ResearchFlowNode[];
  edges: Edge[];
} {
  const paperNodes: ResearchFlowNode[] = examplePapers.map((paper, index) => ({
    id: crypto.randomUUID(),
    type: "researchNode",
    position: {
      x: 80 + index * 360,
      y: 80,
    },
    data: {
      type: "paper",
      paper: {
        ...paper,
        authors: [...paper.authors],
        tags: [...paper.tags],
      },
    },
  }));

  const questionId = crypto.randomUUID();
  const insightId = crypto.randomUUID();
  const noteId = crypto.randomUUID();

  const questionNode: ResearchFlowNode = {
    id: questionId,
    type: "researchNode",
    position: {
      x: 80,
      y: 430,
    },
    data: {
      type: "question",
      question: {
        id: questionId,
        text: "How do these approaches differ in their use of context and external knowledge?",
        relatedPaperIds: paperNodes.map((node) => node.data.paper!.id),
        answered: false,
      },
    },
  };

  const insightNode: ResearchFlowNode = {
    id: insightId,
    type: "researchNode",
    position: {
      x: 440,
      y: 430,
    },
    data: {
      type: "insight",
      insight: {
        id: insightId,
        content:
          "Example observation: These papers illustrate different research directions involving attention-based architectures, language representation and retrieval of external knowledge. Compare their methodologies to investigate these differences.",
        sourceIds: paperNodes.map((node) => node.id),
        type: "synthesis",
        confidence: 0,
      },
    },
  };

  const noteNode: ResearchFlowNode = {
    id: noteId,
    type: "researchNode",
    position: {
      x: 800,
      y: 430,
    },
    data: {
      type: "note",
      note: {
        id: noteId,
        content:
          "Explore this example:\n\n1. Open a paper to read its details.\n2. Switch to Table and compare the papers.\n3. Ask AI about their differences.\n4. Use List to update reading progress.\n5. Add your own research papers.\n\nThe abstracts are paraphrased examples, not full paper text.",
        color: "amber",
      },
    },
  };

  const nodes = [...paperNodes, questionNode, insightNode, noteNode];

  const edges: Edge[] = [
    {
      id: crypto.randomUUID(),
      source: paperNodes[0].id,
      target: paperNodes[1].id,
      sourceHandle: "right",
      targetHandle: "left",
      type: "smoothstep",
      data: {
        relationship: "related",
      },
    },
    {
      id: crypto.randomUUID(),
      source: paperNodes[1].id,
      target: paperNodes[2].id,
      sourceHandle: "right",
      targetHandle: "left",
      type: "smoothstep",
      data: {
        relationship: "related",
      },
    },
    ...paperNodes.map((node) => ({
      id: crypto.randomUUID(),
      source: node.id,
      target: insightId,
      sourceHandle: "bottom",
      targetHandle: "top",
      type: "smoothstep",
      data: {
        relationship: "related",
      },
    })),
  ];

  return {
    nodes,
    edges,
  };
}
