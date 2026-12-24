"use client";

import { useEffect, useRef, useState } from "react";
import { Pencil, X, Loader2 } from "lucide-react";

interface InputDialogProps {
  open: boolean;
  title: string;
  description?: string;
  label: string;
  initialValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  maxLength?: number;
  onClose: () => void;
  onConfirm: (value: string) => void | Promise<void>;
}

export default function InputDialog({
  open,
  title,
  description,
  label,
  initialValue = "",
  placeholder,
  confirmLabel = "Save changes",
  maxLength = 100,
  onClose,
  onConfirm,
}: InputDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingRef = useRef(false);

  const [value, setValue] = useState(initialValue);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      setValue(initialValue);
      setError(null);

      dialog.showModal();

      inputRef.current?.focus();
      inputRef.current?.select();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, initialValue]);

  const handleClose = () => {
    if (pendingRef.current) return;

    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    const trimmedValue = value.trim();

    if (!trimmedValue || pendingRef.current) return;

    if (trimmedValue.length > maxLength) {
      setError(`Maximum ${maxLength} characters allowed.`);
      return;
    }

    pendingRef.current = true;
    setIsPending(true);
    setError(null);

    try {
      await onConfirm(trimmedValue);
      onClose();
    } catch (error) {
      console.error(error);
      setError("Unable to save changes. Please try again.");
    } finally {
      pendingRef.current = false;
      setIsPending(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
      className="fixed inset-0 m-auto w-[calc(100%-32px)] max-w-[400px] rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-[2px]"
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Pencil size={22} />
          </div>

          <button
            type="button"
            disabled={isPending}
            onClick={handleClose}
            aria-label="Close dialog"
            className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-muted disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        <h2 className="text-base font-semibold tracking-tight">{title}</h2>

        {description && (
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}

        <form
          className="mt-5"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit();
          }}
        >
          <label className="mb-2 block text-xs font-medium">
            {label}

            <input
              ref={inputRef}
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                setError(null);
              }}
              placeholder={placeholder}
              maxLength={maxLength}
              disabled={isPending}
              autoFocus
              required
              className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[13px] font-normal outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10 disabled:opacity-50"
            />
          </label>

          <p className="text-right text-[10px] text-muted-foreground">
            {value.length}/{maxLength}
          </p>

          {error && (
            <p role="alert" className="mt-2 text-xs text-red-600">
              {error}
            </p>
          )}

          <div className="mt-5 flex gap-2.5">
            <button
              type="button"
              disabled={isPending}
              onClick={handleClose}
              className="flex-1 cursor-pointer rounded-lg border border-border px-3 py-2.5 text-[13px] font-medium hover:bg-muted disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                isPending ||
                !value.trim() ||
                value.trim() === initialValue.trim()
              }
              className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-[13px] font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending && <Loader2 size={15} className="animate-spin" />}

              {confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
