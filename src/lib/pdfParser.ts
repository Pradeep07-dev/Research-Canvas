export const MAX_PDF_SIZE = 20 * 1024 * 1024;
export const MAX_PDF_TEXT_LENGTH = 60000;

export interface ParsedPDF {
  title: string;
  authors: string;
  fullText: string;
  fileName: string;
  pageCount: number;
  textTruncated: boolean;
}

export async function parseResearchPDF(file: File): Promise<ParsedPDF> {
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("Please select a PDF document.");
  }

  if (file.size > MAX_PDF_SIZE) {
    throw new Error("PDF files must be smaller than 20 MB.");
  }

  const pdfjs = await import("pdfjs-dist");

  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

  const buffer = await file.arrayBuffer();

  const loadingTask = pdfjs.getDocument({
    data: buffer,
    isEvalSupported: false,
  });

  try {
    const pdf = await loadingTask.promise;

    const metadata = await pdf.getMetadata().catch(() => null);

    const info = metadata?.info as
      | { Title?: string; Author?: string }
      | undefined;

    let fullText = "";
    let textTruncated = false;

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();

      const pageText = content.items
        .map((item) =>
          "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : ""
        )
        .join("")
        .trim();

      const section = `\n\n[Page ${pageNumber}]\n${pageText}`;

      if (fullText.length + section.length > MAX_PDF_TEXT_LENGTH) {
        fullText += section.slice(0, MAX_PDF_TEXT_LENGTH - fullText.length);

        textTruncated = true;
        break;
      }

      fullText += section;
    }

    if (!fullText.replace(/\[Page \d+\]/g, "").trim()) {
      throw new Error(
        "No readable text was found. Scanned PDFs are not supported."
      );
    }

    return {
      title:
        info?.Title?.trim() ||
        file.name.replace(/\.pdf$/i, "").replace(/[_-]/g, " "),
      authors: info?.Author?.trim() || "",
      fullText: fullText.trim(),
      fileName: file.name.slice(0, 255),
      pageCount: pdf.numPages,
      textTruncated,
    };
  } finally {
    await loadingTask.destroy();
  }
}
