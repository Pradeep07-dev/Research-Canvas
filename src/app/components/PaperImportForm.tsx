"use client";

import { useRef, useState } from "react";
import { Upload, FileText, Loader2, X, Plus, AlertCircle } from "lucide-react";

import type { PaperData } from "@/src/store/canvasStore";

import { parseResearchPDF, type ParsedPDF } from "@/src/lib/pdfParser";

interface PaperImportFormProps {
  mode: "pdf" | "manual";
  onImport: (paper: PaperData) => void;
}

const inputClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none transition-colors focus:border-primary";

const labelClass = "mb-1.5 block text-xs font-medium text-foreground";

export default function PaperImportForm({
  mode,
  onImport,
}: PaperImportFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [parsedPDF, setParsedPDF] = useState<ParsedPDF | null>(null);

  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState("");
  const [year, setYear] = useState("");
  const [venue, setVenue] = useState("");
  const [abstract, setAbstract] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [tags, setTags] = useState("");

  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    if (loading) return;

    setLoading(true);
    setError(null);
    setParsedPDF(null);
    setShowPreview(false);

    try {
      const result = await parseResearchPDF(file);

      setParsedPDF(result);
      setTitle(result.title.slice(0, 500));
      setAuthors(result.authors);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to read this PDF."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFile = () => {
    setParsedPDF(null);
    setTitle("");
    setAuthors("");
    setShowPreview(false);
    setError(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = () => {
    if (!title.trim() || loading) return;
    if (mode === "pdf" && !parsedPDF) return;

    const url = sourceUrl.trim();

    if (url) {
      try {
        const parsed = new URL(url);

        if (!["http:", "https:"].includes(parsed.protocol)) {
          throw new Error();
        }
      } catch {
        setError("Enter a valid HTTP or HTTPS publication URL.");
        return;
      }
    }

    const publicationYear = year ? Number(year) : 0;

    if (
      year &&
      (!Number.isInteger(publicationYear) ||
        publicationYear < 1000 ||
        publicationYear > new Date().getFullYear())
    ) {
      setError("Enter a valid publication year.");
      return;
    }

    setError(null);

    const paper: PaperData = {
      id: crypto.randomUUID(),
      title: title.trim(),
      authors: authors
        .split(",")
        .map((author) => author.trim())
        .filter(Boolean),
      year: publicationYear,
      venue: venue.trim(),
      abstract: abstract.trim(),
      tags: tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      citations: 0,
      aiSummary: "",
      status: "unread",
      source: mode,
      sourceUrl: url || undefined,
      fullText: parsedPDF?.fullText,
      fileName: parsedPDF?.fileName,
      pageCount: parsedPDF?.pageCount,
      textTruncated: parsedPDF?.textTruncated,
    };

    onImport(paper);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        handleSubmit();
      }}
      className="space-y-5"
    >
      {mode === "pdf" && (
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];

              if (file) void handleFile(file);

              event.target.value = "";
            }}
          />

          {parsedPDF ? (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
              <div className="flex items-start gap-3">
                <FileText size={22} className="shrink-0 text-primary" />

                <div className="min-w-0 flex-1">
                  <p className="break-all text-sm font-medium">
                    {parsedPDF.fileName}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {parsedPDF.pageCount} pages ·{" "}
                    {parsedPDF.fullText.length.toLocaleString()} characters
                    extracted
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRemoveFile}
                  aria-label="Remove PDF"
                  className="cursor-pointer text-muted-foreground hover:text-foreground"
                >
                  <X size={17} />
                </button>
              </div>

              {parsedPDF.textTruncated && (
                <p className="mt-3 text-xs text-amber-600">
                  This document exceeded the text limit. Only the first 60,000
                  characters will be saved.
                </p>
              )}

              <button
                type="button"
                onClick={() => setShowPreview(!showPreview)}
                className="mt-3 cursor-pointer text-xs font-medium text-primary hover:underline"
              >
                {showPreview ? "Hide extracted text" : "Preview extracted text"}
              </button>

              {showPreview && (
                <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-card p-3 font-sans text-xs leading-relaxed">
                  {parsedPDF.fullText}
                </pre>
              )}
            </div>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);

                const file = event.dataTransfer.files[0];

                if (file) void handleFile(file);
              }}
              className={`flex min-h-44 w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-5 transition-colors ${
                dragging
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50 hover:bg-muted/30"
              }`}
            >
              {loading ? (
                <Loader2 size={28} className="animate-spin text-primary" />
              ) : (
                <Upload size={26} className="text-primary" />
              )}

              <span className="text-sm font-medium">
                {loading
                  ? "Extracting research paper..."
                  : "Click to upload or drag and drop"}
              </span>

              <span className="text-xs text-muted-foreground">
                PDF documents up to 20 MB
              </span>
            </button>
          )}
        </div>
      )}

      {(mode === "manual" || parsedPDF) && (
        <>
          <div>
            <label htmlFor="paper-title" className={labelClass}>
              Paper title *
            </label>

            <input
              id="paper-title"
              required
              value={title}
              maxLength={500}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Enter research paper title"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="paper-authors" className={labelClass}>
              Authors
            </label>

            <input
              id="paper-authors"
              value={authors}
              onChange={(event) => setAuthors(event.target.value)}
              placeholder="Separate author names with commas"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="paper-year" className={labelClass}>
                Publication year
              </label>

              <input
                id="paper-year"
                type="number"
                min={1000}
                max={new Date().getFullYear()}
                value={year}
                onChange={(event) => setYear(event.target.value)}
                placeholder="2024"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="paper-venue" className={labelClass}>
                Journal or conference
              </label>

              <input
                id="paper-venue"
                value={venue}
                onChange={(event) => setVenue(event.target.value)}
                placeholder="e.g. NeurIPS"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="paper-abstract" className={labelClass}>
              Abstract
            </label>

            <textarea
              id="paper-abstract"
              rows={4}
              value={abstract}
              maxLength={10000}
              onChange={(event) => setAbstract(event.target.value)}
              placeholder="Enter the paper's abstract"
              className={`${inputClass} resize-y`}
            />

            {mode === "pdf" && (
              <p className="mt-1 text-[11px] text-muted-foreground">
                Optional. Extracted PDF text is stored separately.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="paper-url" className={labelClass}>
              Publication URL
            </label>

            <input
              id="paper-url"
              type="url"
              value={sourceUrl}
              maxLength={2048}
              onChange={(event) => setSourceUrl(event.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="paper-tags" className={labelClass}>
              Tags
            </label>

            <input
              id="paper-tags"
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              placeholder="AI, machine learning, research"
              className={inputClass}
            />
          </div>
        </>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-red-500/5 p-3 text-xs text-red-600"
        >
          <AlertCircle size={15} className="shrink-0" />
          {error}
        </div>
      )}

      <div className="flex justify-end border-t border-border pt-4">
        <button
          type="submit"
          disabled={loading || !title.trim() || (mode === "pdf" && !parsedPDF)}
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={15} />
          Add paper to canvas
        </button>
      </div>
    </form>
  );
}
