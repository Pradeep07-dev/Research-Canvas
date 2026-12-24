import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";

import { auth } from "@/src/auth";

const requestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["system", "user", "assistant"]),
        content: z.string().min(1).max(70000),
      })
    )
    .min(1)
    .max(30),

  stream: z.boolean().default(true),
});

const MAX_REQUEST_LENGTH = 250000;

export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rawBody = await request.text();

    if (rawBody.length > MAX_REQUEST_LENGTH) {
      return NextResponse.json(
        { error: "Request is too large" },
        { status: 413 }
      );
    }

    let body: unknown;

    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request" },
        { status: 400 }
      );
    }

    const result = requestSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Invalid chat request" },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "AI service is unavailable" },
        { status: 503 }
      );
    }

    const { messages, stream } = result.data;

    const genAI = new GoogleGenerativeAI(apiKey);

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
    });

    const prompt = messages
      .map((message) => {
        const role =
          message.role === "system"
            ? "System"
            : message.role === "user"
            ? "User"
            : "Assistant";

        return `${role}: ${message.content}`;
      })
      .join("\n\n");

    if (!stream) {
      const result = await model.generateContent(prompt);

      return NextResponse.json({
        content: result.response.text(),
      });
    }

    const encoder = new TextEncoder();

    const readableStream = new ReadableStream({
      async start(controller) {
        const sendEvent = (data: object) => {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(data)}\n\n`)
          );
        };

        try {
          sendEvent({ type: "start" });

          const result = await model.generateContentStream(prompt, {
            signal: request.signal,
          });

          for await (const chunk of result.stream) {
            if (request.signal.aborted) break;

            const content = chunk.text();

            if (content) {
              sendEvent({
                type: "chunk",
                content,
              });
            }
          }

          if (!request.signal.aborted) {
            sendEvent({ type: "done" });
          }
        } catch (error) {
          if (!request.signal.aborted) {
            console.error("Gemini stream error:", error);

            try {
              sendEvent({
                type: "error",
                error: "Unable to generate AI response",
              });
            } catch {}
          }
        } finally {
          try {
            controller.close();
          } catch {}
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("AI request failed:", error);

    return NextResponse.json(
      { error: "Unable to complete AI request" },
      { status: 500 }
    );
  }
}
