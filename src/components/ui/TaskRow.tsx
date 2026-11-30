import React from "react";
import { ActionType } from "../../types/action";
import { TaskStatus } from "../../types/task";
import { StatusBadge } from "./StatusBadge";

export interface TaskRowProps {
  actionType: ActionType | string;
  title: string;
  description?: string;
  status: TaskStatus;
  requiresApproval?: boolean;
  className?: string;
}

export const TaskRow: React.FC<TaskRowProps> = ({
  actionType,
  title,
  description,
  status,
  requiresApproval = false,
  className = "",
}) => {
  // Action icon resolver
  const getActionIcon = () => {
    const act = actionType.toString();
    if (act.includes("CALL")) {
      return (
        <svg className="w-7 h-7 text-sara-navy" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
      );
    }
    if (act.includes("WHATSAPP")) {
      return (
        <svg className="w-7 h-7 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      );
    }
    if (act.includes("PHOTO") || act.includes("CAPTURE")) {
      return (
        <svg className="w-7 h-7 text-indigo-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
          <circle cx="12" cy="13" r="4" />
        </svg>
      );
    }
    if (act.includes("EMAIL")) {
      return (
        <svg className="w-7 h-7 text-amber-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
          <polyline points="22,6 12,13 2,6" />
        </svg>
      );
    }
    return (
      <svg className="w-7 h-7 text-sara-navy" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 14 14" />
      </svg>
    );
  };

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-sara-warm-surface border-2 border-sara-warm-border shadow-sm min-h-touch ${className}`}
    >
      <div className="flex items-start gap-4">
        <div className="p-3 rounded-2xl bg-sara-warm-subtle border border-sara-warm-border shrink-0">
          {getActionIcon()}
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-senior-base font-bold text-sara-navy">{title}</h4>
            {requiresApproval && (
              <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300">
                Requires Approval
              </span>
            )}
          </div>
          {description && (
            <p className="text-senior-base text-sara-warm-muted leading-snug">{description}</p>
          )}
        </div>
      </div>
      <div className="shrink-0 self-start sm:self-center">
        <StatusBadge status={status} />
      </div>
    </div>
  );
};
