import React from "react";
import { TaskStatus } from "../../types/task";

export interface StatusBadgeProps {
  status: TaskStatus | "Awaiting Approval";
  size?: "default" | "small";
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = "default",
  className = "",
}) => {
  // Normalize key
  const normalizedStatus =
    status === "Awaiting Approval" ? "AwaitingApproval" : status;

  const config = {
    Pending: {
      label: "Pending",
      bg: "bg-slate-100 text-slate-800 border-slate-300",
      icon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      ),
    },
    Running: {
      label: "Running",
      bg: "bg-blue-100 text-blue-900 border-blue-300",
      icon: (
        <svg className="w-5 h-5 animate-spin motion-reduce:animate-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <path d="M21 12a9 9 0 1 1-6.219-8.56" />
        </svg>
      ),
    },
    AwaitingApproval: {
      label: "Awaiting Approval",
      bg: "bg-amber-100 text-amber-900 border-amber-400 font-bold",
      icon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0" />
          <path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v2" />
          <path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v8" />
          <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
        </svg>
      ),
    },
    Completed: {
      label: "Completed",
      bg: "bg-emerald-100 text-emerald-900 border-emerald-300",
      icon: (
        <svg className="w-5 h-5 text-emerald-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      ),
    },
    Failed: {
      label: "Failed",
      bg: "bg-red-100 text-red-900 border-red-400",
      icon: (
        <svg className="w-5 h-5 text-red-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
      ),
    },
    Cancelled: {
      label: "Cancelled",
      bg: "bg-stone-200 text-stone-700 border-stone-300",
      icon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
        </svg>
      ),
    },
  }[normalizedStatus] || {
    label: normalizedStatus,
    bg: "bg-slate-100 text-slate-800 border-slate-300",
    icon: null,
  };

  const sizeClasses = {
    default: "text-base py-1.5 px-3.5 gap-2",
    small: "text-sm py-1 px-2.5 gap-1.5",
  }[size];

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border ${config.bg} ${sizeClasses} ${className}`}
      role="status"
    >
      {config.icon}
      <span>{config.label}</span>
    </span>
  );
};
