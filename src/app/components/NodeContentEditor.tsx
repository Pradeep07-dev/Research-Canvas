"use client";

import { useState, type ReactNode } from "react";
import { Check, X } from "lucide-react";

import {
  useCanvasStore,
  type ResearchFlowNode,
  type ResearchNodeData,
} from "@/src/store/canvasStore";

interface NodeContentEditorProps {
  node: ResearchFlowNode;
  onClose: () => void;
}

interface FieldProps {
  label: string;
  children: ReactNode;
}

const inputClass = `
  w-full rounded-lg border border-border
  bg-background px-3 py-2.5 text-sm text-foreground
  outline-none transition-colors
  placeholder:text-muted-foreground
  focus:border-primary focus:ring-2 focus:ring-primary/10
`;

function Field({ label, children }: FieldProps) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-foreground">{label}</span>

      {children}
    </label>
  );
}

function getInitialValues(data: ResearchNodeData) {
  return {
    title: data.paper?.title ?? "",
    authors: data.paper?.authors.join(", ") ?? "",
    year: String(data.paper?.year ?? new Date().getFullYear()),
    venue: data.paper?.venue ?? "",
    abstract: data.paper?.abstract ?? "",
    tags: data.paper?.tags.join(", ") ?? "",
    status: data.paper?.status ?? "unread",

    content: data.note?.content ?? data.insight?.content ?? "",

    question: data.question?.text ?? "",
    answered: data.question?.answered ?? false,
    answer: data.question?.answer ?? "",

    label: data.cluster?.label ?? "",
    theme: data.cluster?.theme ?? "",
  };
}

function parseCommaSeparated(value: string) {
  return [
    ...new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    ),
  ];
}

export default function NodeContentEditor({
  node,
  onClose,
}: NodeContentEditorProps) {
  const updateNode = useCanvasStore((state) => state.updateNode);

  const [values, setValues] = useState(() => getInitialValues(node.data));

  const [error, setError] = useState("");

  const { data } = node;

  function updateField<K extends keyof typeof values>(
    key: K,
    value: (typeof values)[K]
  ) {
    setValues((previous) => ({
      ...previous,
      [key]: value,
    }));

    setError("");
  }

  const handleSave = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    let updatedData: Partial<ResearchNodeData>;

    switch (data.type) {
      case "paper": {
        if (!data.paper) return;

        if (!values.title.trim()) {
          setError("Paper title is required.");
          return;
        }

        const year = Number(values.year);

        if (
          !Number.isInteger(year) ||
          year < 1 ||
          year > new Date().getFullYear() + 1
        ) {
          setError("Enter a valid publication year.");
          return;
        }

        updatedData = {
          paper: {
            ...data.paper,
            title: values.title.trim(),
            authors: parseCommaSeparated(values.authors),
            year,
            venue: values.venue.trim(),
            abstract: values.abstract.trim(),
            tags: parseCommaSeparated(values.tags),
            status: values.status,
          },
        };

        break;
      }

      case "note": {
        if (!data.note) return;

        if (!values.content.trim()) {
          setError("Note content is required.");
          return;
        }

        updatedData = {
          note: {
            ...data.note,
            content: values.content.trim(),
          },
        };

        break;
      }

      case "insight": {
        if (!data.insight) return;

        if (!values.content.trim()) {
          setError("Insight content is required.");
          return;
        }

        updatedData = {
          insight: {
            ...data.insight,
            content: values.content.trim(),
          },
        };

        break;
      }

      case "question": {
        if (!data.question) return;

        if (!values.question.trim()) {
          setError("Question is required.");
          return;
        }

        if (values.answered && !values.answer.trim()) {
          setError("Enter an answer before marking as answered.");
          return;
        }

        updatedData = {
          question: {
            ...data.question,
            text: values.question.trim(),
            answered: values.answered,
            answer: values.answer.trim() || undefined,
          },
        };

        break;
      }

      case "cluster": {
        if (!data.cluster) return;

        if (!values.label.trim()) {
          setError("Cluster name is required.");
          return;
        }

        updatedData = {
          cluster: {
            ...data.cluster,
            label: values.label.trim(),
            theme: values.theme.trim(),
          },
        };

        break;
      }

      default:
        return;
    }

    updateNode(node.id, updatedData);
    onClose();
  };

  return (
    <form
      onSubmit={handleSave}
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain scrollbar-thin p-4">
        <div>
          <h3 className="text-sm font-semibold capitalize text-foreground">
            Edit {data.type}
          </h3>

          <p className="mt-1 text-xs text-muted-foreground">
            Update the information for this research item.
          </p>
        </div>

        {data.type === "paper" && (
          <>
            <Field label="Title">
              <input
                className={inputClass}
                value={values.title}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder="Paper title"
                required
              />
            </Field>

            <Field label="Authors">
              <input
                className={inputClass}
                value={values.authors}
                onChange={(e) => updateField("authors", e.target.value)}
                placeholder="Separate authors with commas"
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Year">
                <input
                  type="number"
                  min={1}
                  max={new Date().getFullYear() + 1}
                  className={inputClass}
                  value={values.year}
                  onChange={(e) => updateField("year", e.target.value)}
                  required
                />
              </Field>

              <Field label="Venue">
                <input
                  className={inputClass}
                  value={values.venue}
                  onChange={(e) => updateField("venue", e.target.value)}
                  placeholder="arXiv, NeurIPS..."
                />
              </Field>
            </div>

            <Field label="Abstract">
              <textarea
                rows={6}
                className={`${inputClass} resize-y`}
                value={values.abstract}
                onChange={(e) => updateField("abstract", e.target.value)}
                placeholder="Enter the paper abstract"
              />
            </Field>

            <Field label="Tags">
              <input
                className={inputClass}
                value={values.tags}
                onChange={(e) => updateField("tags", e.target.value)}
                placeholder="AI, Transformers, NLP"
              />
            </Field>

            <Field label="Reading status">
              <select
                className={inputClass}
                value={values.status}
                onChange={(e) =>
                  updateField("status", e.target.value as typeof values.status)
                }
              >
                <option value="unread">Unread</option>
                <option value="reviewing">Reviewing</option>
                <option value="annotated">Annotated</option>
                <option value="connected">Connected</option>
                <option value="synthesized">Synthesized</option>
              </select>
            </Field>
          </>
        )}

        {(data.type === "note" || data.type === "insight") && (
          <Field
            label={data.type === "note" ? "Note content" : "Insight content"}
          >
            <textarea
              rows={8}
              className={`${inputClass} resize-y`}
              value={values.content}
              onChange={(e) => updateField("content", e.target.value)}
              placeholder="Write your research findings..."
              required
            />
          </Field>
        )}

        {data.type === "question" && (
          <>
            <Field label="Research question">
              <textarea
                rows={4}
                className={`${inputClass} resize-y`}
                value={values.question}
                onChange={(e) => updateField("question", e.target.value)}
                placeholder="What would you like to investigate?"
                required
              />
            </Field>

            <Field label="Answer">
              <textarea
                rows={5}
                className={`${inputClass} resize-y`}
                value={values.answer}
                onChange={(e) => updateField("answer", e.target.value)}
                placeholder="Record your findings..."
              />
            </Field>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border p-3">
              <input
                type="checkbox"
                className="h-4 w-4 accent-primary"
                checked={values.answered}
                onChange={(e) => updateField("answered", e.target.checked)}
              />

              <span className="text-sm text-foreground">Mark as answered</span>
            </label>
          </>
        )}

        {data.type === "cluster" && (
          <>
            <Field label="Cluster name">
              <input
                className={inputClass}
                value={values.label}
                onChange={(e) => updateField("label", e.target.value)}
                placeholder="Cluster name"
                required
              />
            </Field>

            <Field label="Research theme">
              <textarea
                rows={4}
                className={`${inputClass} resize-y`}
                value={values.theme}
                onChange={(e) => updateField("theme", e.target.value)}
                placeholder="What connects these research items?"
              />
            </Field>
          </>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-xs text-red-600"
          >
            {error}
          </p>
        )}
      </div>

      <div className="flex shrink-0 gap-2 border-t border-border bg-card p-4">
        <button
          type="button"
          onClick={onClose}
          className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted"
        >
          <X size={14} />
          Cancel
        </button>

        <button
          type="submit"
          className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          <Check size={14} />
          Save changes
        </button>
      </div>
    </form>
  );
}
