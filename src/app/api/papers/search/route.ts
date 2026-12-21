import { NextResponse } from "next/server";
import { auth } from "@/src/auth";
import type { PaperData } from "@/src/store/canvasStore";

interface OpenAlexWork {
  id: string;
  display_name: string;
  publication_year: number | null;
  cited_by_count: number;
  authorships: {
    author: {
      display_name: string;
    };
  }[];
  primary_location: {
    source: {
      display_name: string;
    } | null;
  } | null;
  abstract_inverted_index: Record<string, number[]> | null;
  topics?: {
    display_name: string;
  }[];
}

function reconstructAbstract(index: Record<string, number[]> | null): string {
  if (!index) return "";

  const words: string[] = [];

  for (const [word, positions] of Object.entries(index)) {
    for (const position of positions) {
      words[position] = word;
    }
  }

  return words.join(" ").trim();
}

export async function GET(request: Request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim() ?? "";

    if (query.length < 3 || query.length > 300) {
      return NextResponse.json(
        { error: "Enter a search query between 3 and 300 characters." },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENALEX_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Paper search is not configured." },
        { status: 503 }
      );
    }

    const params = new URLSearchParams({
      search: query,
      per_page: "15",
      api_key: apiKey,
      select: [
        "id",
        "display_name",
        "publication_year",
        "cited_by_count",
        "authorships",
        "primary_location",
        "abstract_inverted_index",
        "topics",
      ].join(","),
    });

    const response = await fetch(`https://api.openalex.org/works?${params}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            response.status === 429
              ? "Paper search limit reached. Please try again later."
              : "Unable to retrieve research papers.",
        },
        { status: response.status === 429 ? 429 : 502 }
      );
    }

    const data: { results: OpenAlexWork[] } = await response.json();

    const papers: PaperData[] = data.results.map((work) => ({
      id: work.id,
      title: work.display_name.slice(0, 500),
      authors: work.authorships.map(({ author }) => author.display_name),
      year: work.publication_year ?? 0,
      venue: work.primary_location?.source?.display_name ?? "",
      abstract: reconstructAbstract(work.abstract_inverted_index),
      tags: (work.topics ?? []).slice(0, 5).map((topic) => topic.display_name),
      citations: work.cited_by_count ?? 0,
      aiSummary: "",
      status: "unread",
      source: "openalex",
      sourceUrl: work.id,
    }));

    return NextResponse.json({ papers });
  } catch {
    return NextResponse.json(
      { error: "Paper search failed. Please try again." },
      { status: 500 }
    );
  }
}
