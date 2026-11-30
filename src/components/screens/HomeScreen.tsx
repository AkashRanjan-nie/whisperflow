"use client";

import React, { useState } from "react";
import { MicButton } from "../ui/MicButton";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { LanguageSelect } from "../ui/LanguageSelect";
import { SupportedLanguageCode } from "../../types/common";
import { ALL_DEMO_SCENARIOS, ScenarioDefinition, ScenarioStepLog } from "../../scenarios";

export interface HomeScreenProps {
  language: SupportedLanguageCode;
  onLanguageChange: (lang: SupportedLanguageCode) => void;
  isListening: boolean;
  onToggleMic: () => void;
  transcript: string;
  onTranscriptChange: (text: string) => void;
  spokenFeedback: string;
  onExecutePlan: () => void;
  isProcessing?: boolean;
  activeWorkflowRunning?: boolean;
  onViewActiveWorkflow?: () => void;
  onSelectPrompt?: (promptText: string) => void;
  onPauseWorkflow?: () => void;
  onCancelWorkflow?: () => void;
}

const QUICK_EXAMPLES = [
  {
    title: "Call Ravi & WhatsApp Arrival",
    text: "Call Ravi Sharma. After the call ends, WhatsApp him that I reached home. Then take a selfie and email it to Surbhi.",
    lang: "English",
  },
  {
    title: "Emergency / Doctor Call",
    text: "Call Dr. Arvind Kumar and tell him I have a mild headache.",
    lang: "English",
  },
  {
    title: "Ghar Pahunch Gaye (Hindi)",
    text: "रवि शर्मा को फोन लगाओ और बोलो मैं सुरक्षित घर पहुंच गया।",
    lang: "Hindi",
  },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  language,
  onLanguageChange,
  isListening,
  onToggleMic,
  transcript,
  onTranscriptChange,
  spokenFeedback,
  onExecutePlan,
  isProcessing = false,
  activeWorkflowRunning = false,
  onViewActiveWorkflow,
  onSelectPrompt,
  onPauseWorkflow,
  onCancelWorkflow,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [runningScenarioId, setRunningScenarioId] = useState<string | null>(null);
  const [scenarioLogs, setScenarioLogs] = useState<{ [id: string]: ScenarioStepLog[] }>({});
  const [scenarioResults, setScenarioResults] = useState<{ [id: string]: string }>({});

  const handleRunScenario = async (sc: ScenarioDefinition) => {
    setRunningScenarioId(sc.id);
    setScenarioLogs((prev) => ({ ...prev, [sc.id]: [] }));
    setScenarioResults((prev) => ({ ...prev, [sc.id]: "" }));

    try {
      const res = await sc.run((log) => {
        setScenarioLogs((prev) => ({
          ...prev,
          [sc.id]: [...(prev[sc.id] || []), log],
        }));
      });
      setScenarioResults((prev) => ({
        ...prev,
        [sc.id]: res.success ? `✓ ${res.summary}` : `✕ ${res.summary}`,
      }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setScenarioResults((prev) => ({
        ...prev,
        [sc.id]: `✕ Error: ${msg}`,
      }));
    } finally {
      setRunningScenarioId(null);
    }
  };

  return (
    <div className="flex flex-col space-y-6 max-w-2xl mx-auto w-full px-4 pb-12">
      {/* Top Bar / Language Selector */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">
            SARA Assistant
          </h1>
          <p className="text-sm text-slate-500">
            Tap the large microphone and speak clearly in your language.
          </p>
        </div>
        <div className="w-full sm:w-auto">
          <LanguageSelect
            value={language}
            onChange={onLanguageChange}
          />
        </div>
      </div>

      {/* Active Workflow Alert Banner */}
      {activeWorkflowRunning && (
        <Card elevation="medium" className="flex items-center justify-between flex-wrap gap-3 bg-amber-50/80 border-amber-300">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-violet-600"></span>
            </span>
            <div>
              <p className="font-semibold text-brand-navy">Task in progress</p>
              <p className="text-xs text-slate-600">SARA is running your request</p>
            </div>
          </div>
          <div className="flex gap-2">
            {onViewActiveWorkflow && (
              <Button variant="primary" onClick={onViewActiveWorkflow}>
                View Status
              </Button>
            )}
            {onPauseWorkflow && (
              <Button variant="secondary" onClick={onPauseWorkflow}>
                Pause
              </Button>
            )}
            {onCancelWorkflow && (
              <Button variant="danger" onClick={onCancelWorkflow}>
                Stop
              </Button>
            )}
          </div>
        </Card>
      )}

      {/* Microphone Interaction Center */}
      <Card className="flex flex-col items-center justify-center py-8 text-center space-y-4">
        <MicButton
          state={isProcessing ? "processing" : isListening ? "listening" : "idle"}
          onClick={onToggleMic}
        />
        <div>
          <h2 className="text-lg font-bold text-brand-navy">
            {isListening
              ? "Listening to you..."
              : isProcessing
              ? "Preparing plan..."
              : "Tap microphone to speak"}
          </h2>
          <p className="text-sm text-slate-500 mt-1 max-w-sm">
            {isListening
              ? "Speak at a natural pace. Tap again when finished."
              : "Or pick an example sentence below to test immediately."}
          </p>
        </div>
      </Card>

      {/* Spoken Feedback / SARA Speech Balloon */}
      {spokenFeedback && (
        <div
          role="status"
          aria-live="polite"
          className="bg-brand-violet-bg border-l-4 border-brand-violet p-4 rounded-r-2xl shadow-sm text-brand-navy"
        >
          <span className="text-xs font-bold uppercase tracking-wider text-brand-violet-dark block mb-1">
            SARA says:
          </span>
          <p className="text-base font-medium">{spokenFeedback}</p>
        </div>
      )}

      {/* Editable Transcript Area */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <label htmlFor="transcript-input" className="text-base font-bold text-brand-navy">
            Your Command / Request
          </label>
          <button
            type="button"
            onClick={() => setIsEditing(!isEditing)}
            className="text-xs font-semibold text-brand-violet-dark hover:underline"
          >
            {isEditing ? "Done editing" : "Type / Edit manually"}
          </button>
        </div>

        {isEditing ? (
          <textarea
            id="transcript-input"
            rows={3}
            value={transcript}
            onChange={(e) => onTranscriptChange(e.target.value)}
            placeholder="Type your command here (e.g. Call Ravi Sharma and WhatsApp him...)"
            className="w-full p-3 rounded-xl border-2 border-slate-300 focus:border-brand-violet focus:ring-2 focus:ring-brand-violet-light outline-none text-base text-brand-navy resize-none"
          />
        ) : (
          <div
            onClick={() => setIsEditing(true)}
            className="min-h-[4rem] p-3 rounded-xl bg-slate-50 border border-slate-200 text-brand-navy cursor-pointer hover:bg-slate-100 transition-colors"
            title="Click to edit"
          >
            {transcript ? (
              <p className="text-base leading-relaxed">{transcript}</p>
            ) : (
              <p className="text-sm text-slate-400 italic">
                Your spoken or typed words will appear here. Tap microphone to speak.
              </p>
            )}
          </div>
        )}

        {transcript.trim().length > 0 && (
          <div className="pt-2 flex justify-end">
            <Button
              variant="primary"
              size="large"
              onClick={onExecutePlan}
              disabled={isProcessing}
              className="w-full sm:w-auto"
            >
              {isProcessing ? "Building Steps..." : "Start Tasks →"}
            </Button>
          </div>
        )}
      </Card>

      {/* Quick Example Prompts */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
          Try an example (Senior Scenarios)
        </h3>
        <div className="grid grid-cols-1 gap-2.5">
          {QUICK_EXAMPLES.map((ex, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                onTranscriptChange(ex.text);
                if (onSelectPrompt) onSelectPrompt(ex.text);
              }}
              className="text-left p-3.5 rounded-xl border border-slate-200 bg-white hover:border-brand-violet hover:bg-brand-violet-bg/40 transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-violet"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-brand-violet-dark">
                  {ex.title}
                </span>
                <span className="text-[11px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                  {ex.lang}
                </span>
              </div>
              <p className="text-sm text-slate-700 line-clamp-2">{ex.text}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Five Runnable Demo Scenarios Section */}
      <div className="space-y-4 pt-4 border-t border-slate-200">
        <div>
          <h3 className="text-base font-bold text-brand-navy flex items-center gap-2">
            <span>🧪</span>
            Official Hackathon Demo Scenarios (Layer 9)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Tap "Run Test" on any scenario to observe live step-by-step state transitions, error recoveries, and safety gates.
          </p>
        </div>

        <div className="space-y-3">
          {ALL_DEMO_SCENARIOS.map((sc) => {
            const isRunning = runningScenarioId === sc.id;
            const logs = scenarioLogs[sc.id] || [];
            const result = scenarioResults[sc.id];

            return (
              <Card key={sc.id} className="p-4 space-y-3 bg-white border border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-brand-navy">{sc.title}</h4>
                    <p className="text-xs text-slate-600 mt-0.5">{sc.seniorExplanation}</p>
                  </div>
                  <Button
                    variant="primary"
                    onClick={() => handleRunScenario(sc)}
                    disabled={runningScenarioId !== null}
                    className="self-start sm:self-center text-xs py-2 px-4 shadow-sm"
                  >
                    {isRunning ? "Running..." : "Run Test →"}
                  </Button>
                </div>

                {/* Live Scenario Log Output */}
                {logs.length > 0 && (
                  <div className="mt-2 p-3 bg-slate-900 rounded-xl text-xs space-y-1 font-mono text-slate-200 max-h-48 overflow-y-auto">
                    {logs.map((l, lIdx) => (
                      <div key={lIdx} className="flex items-start gap-2">
                        <span className="text-slate-500">[{l.stage}]</span>
                        <span
                          className={
                            l.status === "completed"
                              ? "text-emerald-400"
                              : l.status === "recovered"
                              ? "text-sky-300 font-semibold"
                              : l.status === "cancelled"
                              ? "text-amber-400"
                              : l.status === "failed"
                              ? "text-red-400"
                              : "text-slate-300"
                          }
                        >
                          {l.description}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Final Result Banner */}
                {result && (
                  <div
                    className={`p-2.5 rounded-xl text-xs font-bold ${
                      result.startsWith("✓")
                        ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                        : "bg-red-100 text-red-900 border border-red-300"
                    }`}
                  >
                    {result}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};
