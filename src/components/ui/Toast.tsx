import React, { useEffect } from "react";

export interface ToastProps {
  message: string;
  type?: "info" | "success" | "warning" | "error";
  onClose?: () => void;
  durationMs?: number;
  className?: string;
}

export const Toast: React.FC<ToastProps> = ({
  message,
  type = "info",
  onClose,
  durationMs = 4000,
  className = "",
}) => {
  useEffect(() => {
    if (durationMs > 0 && onClose) {
      const timer = setTimeout(() => {
        onClose();
      }, durationMs);
      return () => clearTimeout(timer);
    }
  }, [durationMs, onClose]);

  const typeConfig = {
    info: {
      bg: "bg-sara-navy text-white border-sara-navy-light",
      icon: (
        <svg className="w-6 h-6 text-sara-violet-light shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
      ),
    },
    success: {
      bg: "bg-emerald-900 text-white border-emerald-700",
      icon: (
        <svg className="w-6 h-6 text-emerald-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      ),
    },
    warning: {
      bg: "bg-amber-900 text-white border-amber-700",
      icon: (
        <svg className="w-6 h-6 text-amber-300 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      ),
    },
    error: {
      bg: "bg-red-950 text-white border-red-800",
      icon: (
        <svg className="w-6 h-6 text-red-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
      ),
    },
  }[type];

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 right-6 left-6 sm:left-auto sm:max-w-md z-50 flex items-center justify-between gap-4 p-5 rounded-2xl border-2 shadow-2xl ${typeConfig.bg} ${className}`}
    >
      <div className="flex items-center gap-3">
        {typeConfig.icon}
        <span className="text-senior-base font-semibold">{message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="p-2 rounded-lg hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white shrink-0 min-h-touch min-w-touch flex items-center justify-center"
        >
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </div>
  );
};
