import type { ResearchMessage } from "@/src/store/researchChatStore";

interface StreamResearchChatOptions {
  messages: ResearchMessage[];
  onChunk: (content: string) => void;
  signal?: AbortSignal;
}

export async function streamResearchChat({
  messages,
  onChunk,
  signal,
}: StreamResearchChatOptions) {
  const response = await fetch("/api/ai/chat-completion", {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    signal,

    body: JSON.stringify({
      provider: "gemini",
      model: "gemini-2.5-flash",
      stream: true,

      messages: [
        {
          role: "system",

          content:
            "You are a research assistant. Explain concepts clearly, identify research gaps, and help users understand academic topics. Do not invent citations or claim to have read papers that were not provided.",
        },

        ...messages
          .filter((message) => message.content.trim())
          .map((message) => ({
            role: message.role,
            content: message.content,
          })),
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`AI request failed (${response.status})`);
  }

  if (!response.body) {
    throw new Error("Response stream is unavailable");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";
  let completed = false;

  const processEvent = (event: string) => {
    const data = event
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .join("\n");

    if (!data) return;

    const payload = JSON.parse(data);

    if (payload.type === "error") {
      throw new Error(payload.error ?? payload.message ?? "AI response failed");
    }

    if (payload.type === "chunk") {
      const content = payload.content ?? payload.chunk;

      if (typeof content === "string") {
        onChunk(content);
      }
    }

    if (payload.type === "done") {
      completed = true;
    }
  };

  try {
    while (!completed) {
      const { done, value } = await reader.read();

      if (done) {
        buffer += decoder.decode();

        if (buffer.trim()) {
          processEvent(buffer);
        }

        break;
      }

      buffer += decoder.decode(value, {
        stream: true,
      });

      buffer = buffer.replace(/\r\n/g, "\n");

      const events = buffer.split("\n\n");

      buffer = events.pop() ?? "";

      for (const event of events) {
        processEvent(event);

        if (completed) break;
      }
    }

    if (!completed) {
      throw new Error("AI response ended unexpectedly");
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
