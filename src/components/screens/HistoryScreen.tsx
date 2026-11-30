"use client";

import React, { useState } from "react";
import { Workflow } from "../../types/plan";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { StatusBadge } from "../ui/StatusBadge";

export interface HistoryScreenProps {
  workflows: Workflow[];
  onRetryWorkflow: (workflow: Workflow) => void;
  onSelectWorkflow: (workflow: Workflow) => void;
  onClearHistory: () => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  workflows,
  onRetryWorkflow,
  onSelectWorkflow,
  onClearHistory,
}) => {
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string | null>(null);

  const formatDate = (isoString?: string) => {
    if (!isoString) return "Recently";
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="flex flex-col space-y-6 max-w-2xl mx-auto w-full px-4 pb-12">
      <div className="flex items-center justify-between gap-4 pt-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">
            Task History
          </h1>
          <p className="text-sm text-slate-500">
            Past voice commands and actions SARA completed for you.
          </p>
        </div>
        {workflows.length > 0 && (
          <Button variant="secondary" onClick={onClearHistory}>
            Clear History
          </Button>
        )}
      </div>

      {workflows.length === 0 ? (
        <Card className="text-center py-12 space-y-3">
          <span className="text-4xl block">📋</span>
          <h2 className="text-xl font-bold text-brand-navy">No past tasks yet</h2>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            When you ask SARA to make calls, send WhatsApp messages, or email photos, your completed tasks will be saved here safely.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {workflows.map((wf) => {
            const isExpanded = selectedWorkflowId === wf.id;
            const tasks = (wf as any).tasks || [];
            const completedCount = tasks.filter((t: any) => t.status === "Completed").length;

            return (
              <Card key={wf.id} className="space-y-3 transition-shadow hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-base font-bold text-brand-navy line-clamp-2">
                      "{(wf as any).userGoal}"
                    </p>
                    <p className="text-xs text-slate-500">
                      Started: {formatDate(new Date(wf.createdAt).toISOString())} • {completedCount}/{tasks.length} steps completed
                    </p>
                  </div>
                  <StatusBadge
                    status={
                      wf.status === "InProgress"
                        ? "Running"
                        : wf.status === "AwaitingApproval"
                        ? "Awaiting Approval"
                        : wf.status
                    }
                  />
                </div>

                {(wf as any).failureReason && (
                  <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800">
                    <span className="font-bold">Error:</span> {(wf as any).failureReason}
                  </div>
                )}

                {/* Actions row */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 flex-wrap gap-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedWorkflowId(isExpanded ? null : wf.id)}
                      className="text-xs font-semibold text-brand-violet-dark hover:underline"
                    >
                      {isExpanded ? "Hide Steps" : "View Steps"}
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => onSelectWorkflow(wf)}
                      className="text-xs font-semibold text-brand-violet-dark hover:underline"
                    >
                      Open in Execution View
                    </button>
                  </div>

                  <Button
                    variant="secondary"
                    onClick={() => onRetryWorkflow(wf)}
                  >
                    🔄 Repeat Task
                  </Button>
                </div>

                {/* Expanded step details */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-slate-200 space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Step by Step Log:
                    </h4>
                    <div className="space-y-1.5">
                      {tasks.map((task: any, idx: number) => (
                        <div
                          key={task.id}
                          className="flex items-center justify-between p-2 rounded-lg bg-slate-50 text-xs"
                        >
                          <span className="font-medium text-slate-700">
                            {idx + 1}. {task.actionType}
                          </span>
                          <span className="font-semibold text-slate-600">
                            {task.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
