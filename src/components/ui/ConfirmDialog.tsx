"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Trash2, X, Loader2 } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "default";
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "default",
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pendingRef = useRef(false);

  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    if (pendingRef.current) return;

    setError(null);
    onClose();
  };

  const handleConfirm = async () => {
    if (pendingRef.current) return;

    pendingRef.current = true;
    setIsPending(true);
    setError(null);

    try {
      await onConfirm();
      onClose();
    } catch (error) {
      console.error(error);
      setError("Unable to complete the action. Please try again.");
    } finally {
      pendingRef.current = false;
      setIsPending(false);
    }
  };

  const isDanger = variant === "danger";
  const DialogIcon = isDanger ? Trash2 : AlertTriangle;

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
      className="fixed inset-0 m-auto w-[calc(100%-32px)] max-w-[400px] overflow-visible rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-[2px]"
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between">
          <div
            className={`flex size-12 items-center justify-center rounded-xl ${
              isDanger ? "bg-red-50 text-red-600" : "bg-primary/10 text-primary"
            }`}
          >
            <DialogIcon size={23} />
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

        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          {description}
        </p>

        {error && (
          <p role="alert" className="mt-3 text-xs text-red-600">
            {error}
          </p>
        )}

        <div className="mt-6 flex gap-2.5">
          <button
            type="button"
            autoFocus
            disabled={isPending}
            onClick={handleClose}
            className="flex-1 cursor-pointer rounded-lg border border-border px-3 py-2.5 text-[13px] font-medium hover:bg-muted disabled:opacity-50"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            disabled={isPending}
            onClick={() => void handleConfirm()}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-[13px] font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
              isDanger
                ? "bg-red-600 hover:bg-red-700"
                : "bg-primary hover:bg-primary/90"
            }`}
          >
            {isPending && <Loader2 size={15} className="animate-spin" />}

            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
