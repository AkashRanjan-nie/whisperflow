"use client";

import React, { useState } from "react";
import { Workflow, Plan } from "../../types/plan";
import { TaskStatus } from "../../types/task";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { ProgressBar } from "../ui/ProgressBar";
import { TaskRow } from "../ui/TaskRow";
import { StatusBadge } from "../ui/StatusBadge";

export interface ExecutionScreenProps {
  workflow: Workflow | null;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
  onBackToHome: () => void;
  onTaskClick?: (taskId: string) => void;
}

export const ExecutionScreen: React.FC<ExecutionScreenProps> = ({
  workflow,
  onPause,
  onResume,
  onCancel,
  onBackToHome,
  onTaskClick,
}) => {
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  if (!workflow) {
    return (
      <div className="max-w-2xl mx-auto w-full px-4 py-12 text-center space-y-4">
        <h2 className="text-2xl font-bold text-brand-navy">No Active Task Plan</h2>
        <p className="text-slate-500">Go back to the home screen and speak a request to begin.</p>
        <Button variant="primary" onClick={onBackToHome}>
          Return Home
        </Button>
      </div>
    );
  }

  const { userGoal, status, tasks, failureReason } = workflow as any;
  const isPaused = status === "Paused";
  const isRunning = status === "InProgress" || status === "Running" || status === "AwaitingApproval";
  const isTerminal = status === "Completed" || status === "Failed" || status === "Cancelled";

  const completedCount = Array.isArray(tasks)
    ? tasks.filter((t: any) => t.status === "Completed").length
    : 0;
  const totalCount = Array.isArray(tasks) ? tasks.length : 1;
  const progressPct = Math.round((completedCount / totalCount) * 100);

  return (
    <div className="flex flex-col space-y-6 max-w-2xl mx-auto w-full px-4 pb-12">
      {/* Header with Back button and Status */}
      <div className="flex items-center justify-between gap-4 pt-2">
        <button
          type="button"
          onClick={onBackToHome}
          className="flex items-center text-sm font-semibold text-brand-violet-dark hover:underline py-2"
        >
          ← Back to Home
        </button>
        <StatusBadge
          status={
            status === "InProgress"
              ? "Running"
              : status === "AwaitingApproval"
              ? "Awaiting Approval"
              : status === "Paused"
              ? "Pending"
              : status
          }
        />
      </div>

      {/* Goal Summary Card */}
      <Card className="space-y-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1">
            Original Request
          </span>
          <p className="text-lg font-bold text-brand-navy leading-snug">
            "{userGoal}"
          </p>
        </div>

        {/* Progress Bar */}
        <div className="pt-2">
          <ProgressBar
            value={progressPct}
            label={`Step ${completedCount} of ${totalCount}`}
          />
        </div>

        {/* Failure reason if any */}
        {failureReason && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-sm">
            <span className="font-bold">Error: </span>
            {failureReason}
          </div>
        )}

        {/* Workflow Controls */}
        <div className="flex flex-wrap gap-3 pt-2">
          {isRunning && (
            <Button variant="secondary" onClick={onPause}>
              Pause Plan
            </Button>
          )}
          {isPaused && (
            <Button variant="primary" onClick={onResume}>
              Resume Plan
            </Button>
          )}
          {!isTerminal && (
            <Button variant="danger" onClick={onCancel}>
              Stop / Cancel
            </Button>
          )}
          {isTerminal && (
            <Button variant="primary" onClick={onBackToHome}>
              Start New Request
            </Button>
          )}
        </div>
      </Card>

      {/* Task Sequence List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-brand-navy uppercase tracking-wider">
            Execution Steps ({tasks.length})
          </h2>
          <span className="text-xs text-slate-500">Tap a step for details</span>
        </div>

        <div className="space-y-2.5">
          {tasks.map((task: any, index: number) => {
            const isExpanded = expandedTaskId === task.id;
            return (
              <div key={task.id} className="space-y-1">
                <div
                  onClick={() => {
                    setExpandedTaskId(isExpanded ? null : task.id);
                    if (onTaskClick) onTaskClick(task.id);
                  }}
                  className="cursor-pointer"
                >
                  <TaskRow
                    actionType={task.actionType}
                    title={`${index + 1}. ${task.actionType.replace(/_/g, " ")}`}
                    description={
                      task.params && Object.keys(task.params).length > 0
                        ? Object.entries(task.params)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(", ")
                        : undefined
                    }
                    status={task.status}
                    requiresApproval={task.requiresApproval}
                  />
                </div>
                {isExpanded && (
                  <div className="mx-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1.5 text-slate-700 animate-fadeIn">
                    <p>
                      <span className="font-semibold">Action:</span> {task.actionType}
                    </p>
                    <p>
                      <span className="font-semibold">Requires Approval:</span>{" "}
                      {task.requiresApproval ? "Yes (Senior Safety Gate)" : "No"}
                    </p>
                    {task.params && Object.keys(task.params).length > 0 && (
                      <p>
                        <span className="font-semibold">Parameters:</span>{" "}
                        <code className="bg-slate-200 px-1 py-0.5 rounded">
                          {JSON.stringify(task.params)}
                        </code>
                      </p>
                    )}
                    {task.result && (
                      <p className="text-emerald-700">
                        <span className="font-semibold">Result:</span>{" "}
                        {JSON.stringify(task.result)}
                      </p>
                    )}
                    {task.error && (
                      <p className="text-red-700">
                        <span className="font-semibold">Error:</span> {task.error}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
