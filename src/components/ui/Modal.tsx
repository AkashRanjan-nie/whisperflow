import React, { useEffect } from "react";
import { Button } from "./Button";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  confirmLabel?: string;
  onConfirm?: () => void;
  cancelLabel?: string;
  danger?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  confirmLabel,
  onConfirm,
  cancelLabel = "Cancel",
  danger = false,
}) => {
  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-sara-navy/70 backdrop-blur-sm transition-opacity duration-150 motion-reduce:transition-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      aria-describedby={description ? "modal-description" : undefined}
    >
      <div
        className="w-full max-w-lg bg-sara-warm-surface rounded-3xl border-2 border-sara-warm-border p-6 sm:p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-150 motion-reduce:animate-none space-y-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="modal-title" className="text-senior-xl font-extrabold text-sara-navy">
              {title}
            </h2>
            {description && (
              <p id="modal-description" className="text-senior-base text-sara-warm-muted mt-1">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-3 text-sara-warm-muted hover:text-sara-navy rounded-full focus-visible:ring-4 focus-visible:ring-sara-violet min-w-touch min-h-touch flex items-center justify-center"
          >
            <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="text-senior-base text-sara-warm-text">{children}</div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t-2 border-sara-warm-border">
          <Button variant="secondary" onClick={onClose}>
            {cancelLabel}
          </Button>
          {onConfirm && (
            <Button
              variant={danger ? "danger" : "primary"}
              onClick={() => {
                onConfirm();
              }}
            >
              {confirmLabel || "Confirm"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
