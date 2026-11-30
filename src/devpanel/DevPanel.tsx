"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { globalEventBus } from "../core/eventBus";
import { globalOrchestrator } from "../engine/orchestrator";
import { globalAdapterRegistry } from "../engine/registry";
import { saraRepository } from "../core/store";
import { AppEvent } from "../types/event";
import { Workflow } from "../types/plan";
import { Task } from "../types/task";
import { EngineEvent } from "../engine/types";
import { maskSensitiveObject } from "./masking";

export const DevPanel: React.FC = () => {
  const [activeWorkflow, setActiveWorkflow] = useState<Workflow | null>(null);
  const [lastEvent, setLastEvent] = useState<AppEvent | null>(null);
  const [lastEngineEvent, setLastEngineEvent] = useState<EngineEvent | null>(null);
  const [allEvents, setAllEvents] = useState<readonly AppEvent[]>([]);
  const [activeTab, setActiveTab] = useState<"overview" | "tasks" | "adapters" | "events">("overview");

  useEffect(() => {
    // 1. Initial snapshot
    const current = globalOrchestrator.getActiveWorkflow();
    if (current) {
      setActiveWorkflow({ ...current });
    }
    setAllEvents(globalEventBus.getEventLog());

    // 2. EventBus subscription for last event
    const unsubEventBus = globalEventBus.subscribeAll((event) => {
      setLastEvent(event);
      setAllEvents(globalEventBus.getEventLog());
      const wf = globalOrchestrator.getActiveWorkflow();
      if (wf) setActiveWorkflow({ ...wf });
    });

    // 3. Engine orchestrator subscription
    const unsubEngine = globalOrchestrator.onEngineEvent((evt) => {
      setLastEngineEvent(evt);
      const wf = globalOrchestrator.getActiveWorkflow();
      if (wf) setActiveWorkflow({ ...wf });
    });

    return () => {
      unsubEventBus();
      unsubEngine();
    };
  }, []);

  const adapters = globalAdapterRegistry.getAllAdapters();
  const currentTask: Task | undefined = activeWorkflow?.tasks?.find(
    (t) => t.status === "Running" || t.status === "AwaitingApproval"
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-mono text-xs flex flex-col">
      {/* Top Bar with return link to Senior UI */}
      <header className="bg-slate-900 border-b border-slate-800 p-4 sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <span className="text-xl">🛠️</span>
          <div>
            <h1 className="font-extrabold text-sm tracking-wider text-emerald-400">
              SARA DEVELOPER PANEL
            </h1>
            <p className="text-[11px] text-slate-400">
              Read-Only Inspector • Strict Privacy Masking (PII Redacted)
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <span className="bg-slate-800 text-slate-300 px-2.5 py-1 rounded-md text-[11px] border border-slate-700">
            Route: /dev
          </span>
          <Link
            href="/"
            className="bg-brand-violet hover:bg-violet-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors shadow-sm"
          >
            ← Back to Senior UI (Home)
          </Link>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-slate-900/60 border-b border-slate-800 px-4 flex gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={`py-2.5 px-3 font-semibold border-b-2 transition-colors ${
            activeTab === "overview"
              ? "border-emerald-400 text-emerald-400 bg-slate-800/50"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          Overview & Plan
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("tasks")}
          className={`py-2.5 px-3 font-semibold border-b-2 transition-colors ${
            activeTab === "tasks"
              ? "border-emerald-400 text-emerald-400 bg-slate-800/50"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          Tasks & Results ({activeWorkflow?.tasks?.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("adapters")}
          className={`py-2.5 px-3 font-semibold border-b-2 transition-colors ${
            activeTab === "adapters"
              ? "border-emerald-400 text-emerald-400 bg-slate-800/50"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          Adapters ({adapters.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("events")}
          className={`py-2.5 px-3 font-semibold border-b-2 transition-colors ${
            activeTab === "events"
              ? "border-emerald-400 text-emerald-400 bg-slate-800/50"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          Event Bus Log ({allEvents.length})
        </button>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 p-4 max-w-6xl w-full mx-auto space-y-4">
        {/* TAB 1: OVERVIEW & PLAN */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Parsed Intent & User Goal */}
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
              <h3 className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">
                1. Parsed Intent & Goal
              </h3>
              {activeWorkflow ? (
                <div className="space-y-1.5">
                  <p className="text-slate-400">
                    <span className="font-semibold text-slate-200">User Goal:</span>{" "}
                    "{maskSensitiveObject(activeWorkflow.userGoal)}"
                  </p>
                  <p className="text-slate-400">
                    <span className="font-semibold text-slate-200">Workflow ID:</span>{" "}
                    <code>{activeWorkflow.id}</code>
                  </p>
                  <p className="text-slate-400">
                    <span className="font-semibold text-slate-200">Plan ID:</span>{" "}
                    <code>{activeWorkflow.planId}</code>
                  </p>
                  <p className="text-slate-400">
                    <span className="font-semibold text-slate-200">Status:</span>{" "}
                    <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 font-bold">
                      {activeWorkflow.status}
                    </span>
                  </p>
                </div>
              ) : (
                <p className="text-slate-500 italic">No active workflow in memory.</p>
              )}
            </div>

            {/* Current Task Status */}
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
              <h3 className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">
                2. Current Task in Flight
              </h3>
              {currentTask ? (
                <div className="space-y-1.5">
                  <p className="text-slate-400">
                    <span className="font-semibold text-slate-200">Action:</span>{" "}
                    <span className="text-emerald-400 font-bold">{currentTask.actionType}</span>
                  </p>
                  <p className="text-slate-400">
                    <span className="font-semibold text-slate-200">Status:</span>{" "}
                    {currentTask.status}
                  </p>
                  <p className="text-slate-400">
                    <span className="font-semibold text-slate-200">Requires Approval:</span>{" "}
                    {currentTask.requiresApproval ? "Yes" : "No"}
                  </p>
                  <p className="text-slate-400">
                    <span className="font-semibold text-slate-200">Idempotency Key:</span>{" "}
                    <code>{currentTask.idempotencyKey}</code>
                  </p>
                  <div>
                    <span className="font-semibold text-slate-200 block mb-1">
                      Masked Parameters:
                    </span>
                    <pre className="p-2 rounded bg-slate-950 text-[10px] text-slate-300 overflow-x-auto">
                      {JSON.stringify(maskSensitiveObject(currentTask.params), null, 2)}
                    </pre>
                  </div>
                </div>
              ) : (
                <p className="text-slate-500 italic">Idle / No task actively running.</p>
              )}
            </div>

            {/* Last Event Received */}
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
              <h3 className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">
                3. Last Event Received (EventBus)
              </h3>
              {lastEvent ? (
                <div className="space-y-1.5">
                  <p className="text-slate-400">
                    <span className="font-semibold text-slate-200">Type:</span>{" "}
                    <span className="text-sky-400 font-bold">{lastEvent.type}</span>
                  </p>
                  <p className="text-slate-400">
                    <span className="font-semibold text-slate-200">Event ID:</span>{" "}
                    <code>{lastEvent.id}</code>
                  </p>
                  <p className="text-slate-400">
                    <span className="font-semibold text-slate-200">Timestamp:</span>{" "}
                    {new Date(lastEvent.timestamp).toLocaleTimeString()}
                  </p>
                  <div>
                    <span className="font-semibold text-slate-200 block mb-1">
                      Masked Payload:
                    </span>
                    <pre className="p-2 rounded bg-slate-950 text-[10px] text-slate-300 overflow-x-auto">
                      {JSON.stringify(maskSensitiveObject(lastEvent.payload), null, 2)}
                    </pre>
                  </div>
                </div>
              ) : (
                <p className="text-slate-500 italic">No events received yet.</p>
              )}
            </div>

            {/* Error and Recovery History */}
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
              <h3 className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">
                4. Error & Recovery History
              </h3>
              {lastEngineEvent?.error ? (
                <div className="p-2.5 bg-red-950/40 border border-red-800 rounded-lg text-red-300 space-y-1">
                  <p className="font-bold">Latest Error:</p>
                  <p>{lastEngineEvent.error}</p>
                  <p className="text-[10px] text-red-400">
                    Task ID: {lastEngineEvent.taskId} • Action: {lastEngineEvent.actionType}
                  </p>
                </div>
              ) : (
                <p className="text-emerald-400/90 flex items-center gap-1.5">
                  <span>✓</span>
                  No unhandled errors. System operating within verified safety state.
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: TASKS & RESULTS */}
        {activeTab === "tasks" && (
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <h3 className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">
              Task Plan Execution List ({activeWorkflow?.tasks?.length || 0})
            </h3>
            {activeWorkflow && activeWorkflow.tasks.length > 0 ? (
              <div className="space-y-2">
                {activeWorkflow.tasks.map((t, idx) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex flex-col space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-200">
                        {idx + 1}. {t.actionType}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          t.status === "Completed"
                            ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                            : t.status === "Running"
                            ? "bg-sky-950 text-sky-400 border border-sky-800"
                            : t.status === "AwaitingApproval"
                            ? "bg-amber-950 text-amber-400 border border-amber-800"
                            : t.status === "Failed"
                            ? "bg-red-950 text-red-400 border border-red-800"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-400 grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1">
                      <p>Depends On: [{t.dependsOn.join(", ") || "None"}]</p>
                      <p>Requires Approval: {t.requiresApproval ? "Yes" : "No"}</p>
                      <p>Idempotency Key: {t.idempotencyKey}</p>
                      {t.retryPolicy && (
                        <p>
                          Retry: {t.retryPolicy.currentRetryCount}/{t.retryPolicy.maxRetries}
                        </p>
                      )}
                    </div>

                    {t.result && (
                      <div className="pt-1">
                        <span className="text-[10px] text-emerald-400 block font-semibold">
                          Execution Result (Masked):
                        </span>
                        <pre className="p-2 rounded bg-slate-900 text-[10px] text-slate-300 overflow-x-auto">
                          {JSON.stringify(maskSensitiveObject(t.result), null, 2)}
                        </pre>
                      </div>
                    )}

                    {t.error && (
                      <div className="p-2 rounded bg-red-950/60 border border-red-900 text-red-300 text-[10px]">
                        Error: {t.error}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500 italic">No tasks in plan.</p>
            )}
          </div>
        )}

        {/* TAB 3: ADAPTERS */}
        {activeTab === "adapters" && (
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <h3 className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">
              Registered Adapters & Execution Modes ({adapters.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {adapters.map((a) => (
                <div
                  key={a.id}
                  className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200">{a.id}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        a.mode === "REAL"
                          ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                          : "bg-sky-950 text-sky-400 border border-sky-800"
                      }`}
                    >
                      {a.mode}
                    </span>
                  </div>
                  <p className="text-slate-400 text-[11px]">
                    <span className="font-semibold text-slate-300">Capabilities:</span>{" "}
                    {a.capabilities.join(", ")}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: EVENT BUS LOG */}
        {activeTab === "events" && (
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <h3 className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">
              Event Bus History ({allEvents.length})
            </h3>
            <div className="space-y-1.5 max-h-[500px] overflow-y-auto">
              {allEvents.map((evt, idx) => (
                <div
                  key={evt.id || idx}
                  className="p-2.5 rounded bg-slate-950 border border-slate-800 text-[11px] flex flex-col space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sky-400">{evt.type}</span>
                    <span className="text-slate-500 text-[10px]">
                      {new Date(evt.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <pre className="text-[10px] text-slate-400 overflow-x-auto bg-slate-900/60 p-1.5 rounded">
                    {JSON.stringify(maskSensitiveObject(evt.payload), null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
