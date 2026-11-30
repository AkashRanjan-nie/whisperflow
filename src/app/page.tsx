"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { SupportedLanguageCode, Contact, UserSettings } from "../types/common";
import { Workflow } from "../types/plan";
import { Task } from "../types/task";
import { AppEventType } from "../types/event";

// Core and Engine
import { globalEventBus } from "../core/eventBus";
import { saraRepository, DEFAULT_USER_SETTINGS } from "../core/store";
import { globalOrchestrator } from "../engine/orchestrator";
import { globalAdapterRegistry } from "../engine/registry";
// Planner & Parser
import { parseIntent } from "../planner/intentParser";
import { buildPlan } from "../planner/planBuilder";
import { validatePlan } from "../planner/planValidator";
import { SupportedLanguage } from "../planner/types";

// Voice
import { useVoiceSession } from "../voice/useVoiceSession";

// UI Components
import { DemoModeBadge } from "../components/ui/DemoModeBadge";
import { Toast, ToastProps } from "../components/ui/Toast";

// Layer 7 Screen Components
import {
  HomeScreen,
  ExecutionScreen,
  ApprovalModal,
  ContactSelectionModal,
  CameraPreviewModal,
  HistoryScreen,
  SettingsScreen,
  IntegrationStatus,
} from "../components/screens";

// Layer 8 Simulation Components
import {
  CallScreen,
  WhatsAppSim,
  EmailSim,
  DemoCameraView,
} from "../components/sim";

// Seed contacts for disambiguation demo
import { SEED_CONTACTS } from "../data/seedContacts";

type ActiveTab = "home" | "execution" | "history" | "settings";

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<ActiveTab>("home");

  // Settings State
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);

  useEffect(() => {
    saraRepository.settings.getSettings().then((s) => {
      if (s) setSettings(s);
    });
  }, []);

  // Apply senior font scale CSS variable to document root
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.style.setProperty(
        "--sara-base-size",
        settings.largeText ? "24px" : "20px"
      );
    }
  }, [settings.largeText]);

  // Toast Notification State
  const [toast, setToast] = useState<Omit<ToastProps, "onClose"> | null>(null);
  const showToast = useCallback((message: string, type: ToastProps["type"] = "info") => {
    setToast({ message, type });
  }, []);

  // User transcript input state
  const [transcript, setTranscript] = useState<string>("");

  // Voice Session Hook
  const {
    voiceState,
    recognition,
    startSession,
    stopSession,
    speakResponse,
  } = useVoiceSession({
    language: settings.language as any,
    onTranscriptReady: (spokenText) => {
      setTranscript(spokenText);
    },
  });

  const isListening = recognition.isListening;
  const isProcessing = voiceState === "processing";

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopSession();
    } else {
      startSession();
    }
  }, [isListening, startSession, stopSession]);

  const speak = useCallback(
    (text: string) => {
      speakResponse(text);
    },
    [speakResponse]
  );

  // Workflow & Execution State
  const [activeWorkflow, setActiveWorkflow] = useState<Workflow | null>(null);
  const [historyWorkflows, setHistoryWorkflows] = useState<Workflow[]>([]);
  const [spokenFeedback, setSpokenFeedback] = useState<string>(
    "Namaste! I am SARA. Tap the microphone and tell me what you need."
  );

  // Approval Modal State
  const [approvalModalData, setApprovalModalData] = useState<{
    isOpen: boolean;
    taskId: string;
    actionTitle: string;
    recipientName?: string;
    recipientContact?: string;
    messageContent?: string;
    attachmentUrl?: string;
    attachmentName?: string;
  } | null>(null);

  // Contact Disambiguation State
  const [contactModalData, setContactModalData] = useState<{
    isOpen: boolean;
    searchQuery: string;
    contacts: Contact[];
    resolveCallback?: (c: Contact) => void;
  } | null>(null);

  // Camera Preview Modal State
  const [cameraModalData, setCameraModalData] = useState<{
    isOpen: boolean;
    photoUrl: string | null;
    taskId?: string;
  } | null>(null);

  // Active Simulation State
  const [activeCallSim, setActiveCallSim] = useState<{
    contactName: string;
    phoneNumber?: string;
  } | null>(null);

  const [activeWhatsAppSim, setActiveWhatsAppSim] = useState<{
    recipientName: string;
    recipientPhone?: string;
    message: string;
    taskId: string;
  } | null>(null);

  const [activeEmailSim, setActiveEmailSim] = useState<{
    recipientName: string;
    recipientEmail: string;
    subject: string;
    body: string;
    attachmentUrl?: string;
    taskId: string;
  } | null>(null);

  const [showDemoCamera, setShowDemoCamera] = useState<boolean>(false);

  // Load history from repository
  const refreshHistory = useCallback(async () => {
    try {
      const all = await saraRepository.workflows.getAll();
      setHistoryWorkflows(all);
    } catch {
      setHistoryWorkflows([]);
    }
  }, []);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  // Synchronize Orchestrator Events
  useEffect(() => {
    const unsubscribe = globalOrchestrator.onEngineEvent((event) => {
      // Refresh active workflow
      const current = globalOrchestrator.getActiveWorkflow();
      if (current) {
        setActiveWorkflow({ ...current });
      }

      const currentTasks = current?.tasks || [];
      const currentTask = event.taskId
        ? currentTasks.find((t) => t.id === event.taskId)
        : undefined;

      if (event.type === "TASK_STARTED") {
        if (event.actionType === "CALL_CONTACT") {
          const contactName = String(currentTask?.params?.contactName || "Ravi Sharma");
          const phoneNumber = String(currentTask?.params?.phone || currentTask?.params?.phoneNumber || "+91 98765 43210");
          setActiveCallSim({ contactName, phoneNumber });
        } else if (event.actionType === "WAIT_FOR_CALL_ENDED") {
          setSpokenFeedback("Phone call in progress. Tap 'End Call' when finished.");
        }
      } else if (event.type === "TASK_COMPLETED") {
        if (event.actionType === "WAIT_FOR_CALL_ENDED") {
          setActiveCallSim(null);
        } else if (event.actionType === "CALL_CONTACT") {
          showToast("Phone call placed successfully.", "success");
        } else if (event.actionType === "SEND_WHATSAPP_MESSAGE") {
          showToast("WhatsApp message sent (simulated).", "success");
          setSpokenFeedback("WhatsApp message delivered to recipient.");
          setActiveWhatsAppSim(null);
        } else if (event.actionType === "SEND_EMAIL") {
          showToast("Email delivered (simulated).", "success");
          setSpokenFeedback("Email delivered to recipient.");
          setActiveEmailSim(null);
        } else if (event.actionType === "CAPTURE_PHOTO") {
          const photoUrl = (currentTask?.result as { photoUrl?: string })?.photoUrl;
          if (photoUrl) {
            setCameraModalData({
              isOpen: true,
              photoUrl,
              taskId: event.taskId,
            });
          }
        }
      } else if (event.type === "TASK_AWAITING_APPROVAL") {
        const params = (currentTask?.params as Record<string, unknown>) || {};
        const isEmail = event.actionType === "REQUEST_EMAIL_APPROVAL";
        if (isEmail) {
          setActiveEmailSim({
            recipientName: String(params.recipientName || "Surbhi"),
            recipientEmail: String(params.recipientEmail || params.email || "surbhi@example.com"),
            subject: String(params.subject || "Photo from Home - SARA"),
            body: String(params.body || params.message || "I reached home safely."),
            attachmentUrl: params.attachmentUrl ? String(params.attachmentUrl) : undefined,
            taskId: event.taskId || "",
          });
        } else {
          setActiveWhatsAppSim({
            recipientName: String(params.recipientName || "Ravi Sharma"),
            recipientPhone: String(params.phone || "+91 98765 43210"),
            message: String(params.message || "I reached home safely."),
            taskId: event.taskId || "",
          });
        }

        setApprovalModalData({
          isOpen: true,
          taskId: event.taskId || "",
          actionTitle: isEmail ? "Send Email with Photo?" : "Send WhatsApp Message?",
          recipientName: String(params.recipientName || "Contact"),
          recipientContact: String(params.recipient || params.phone || params.email || ""),
          messageContent: String(params.message || params.body || "I reached home safely."),
          attachmentUrl: params.attachmentUrl ? String(params.attachmentUrl) : undefined,
          attachmentName: params.attachmentUrl ? "Selfie Photo" : undefined,
        });
        setSpokenFeedback(
          isEmail
            ? "Please approve sending the photo email."
            : "Please approve sending the WhatsApp message."
        );
      } else if (event.type === "WORKFLOW_COMPLETED") {
        showToast("All tasks completed successfully!", "success");
        setSpokenFeedback("All tasks have been completed safely. You are all set!");
        refreshHistory();
      } else if (event.type === "WORKFLOW_FAILED") {
        showToast(`Workflow stopped: ${event.error}`, "error");
        setSpokenFeedback("One of the steps could not be completed.");
        refreshHistory();
      }
    });

    return () => {
      unsubscribe();
    };
  }, [showToast, refreshHistory]);

  // Execute Plan from User Transcript
  const handleExecuteTranscript = useCallback(async () => {
    if (!transcript.trim()) {
      showToast("Please speak or type a command first.", "warning");
      return;
    }

    try {
      setSpokenFeedback("Analyzing your request and preparing steps...");

      // 1. Map user language to planner parser language
      const langMap: Record<SupportedLanguageCode, SupportedLanguage> = {
        "en-IN": "en",
        "hi-IN": "hi",
        "kn-IN": "kn",
        "ta-IN": "en",
        "te-IN": "en",
        "bn-IN": "en",
        "mr-IN": "en",
      };
      const plannerLang = langMap[settings.language] || "auto";

      const parseResult = await parseIntent(transcript, plannerLang);

      // Check if clarification is needed
      if ("needsClarification" in parseResult && parseResult.needsClarification) {
        const question =
          parseResult.clarificationQuestion ||
          "Could you please specify who you want to contact?";
        setSpokenFeedback(question);
        showToast(question, "warning");
        speak(question);
        return;
      }

      // Check for contact disambiguation (e.g. "Ravi Sharma")
      const lowerTranscript = transcript.toLowerCase();
      if (lowerTranscript.includes("ravi sharma") || lowerTranscript.includes("ravi")) {
        const raviMatches = SEED_CONTACTS.filter((c) =>
          c.name.toLowerCase().includes("ravi")
        );
        if (raviMatches.length > 1) {
          setContactModalData({
            isOpen: true,
            searchQuery: "Ravi Sharma",
            contacts: raviMatches,
            resolveCallback: (selected) => {
              proceedWithPlanCreation(parseResult, selected);
            },
          });
          return;
        }
      }

      // 2. Direct plan creation
      await proceedWithPlanCreation(parseResult);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      showToast(`Error: ${msg}`, "error");
      setSpokenFeedback("Sorry, I could not understand that command. Please try again.");
    }
  }, [transcript, settings.language, speak, showToast]);

  const proceedWithPlanCreation = async (
    parsedIntent: any,
    disambiguatedContact?: Contact
  ) => {
    const plan = buildPlan(parsedIntent);

    // If contact disambiguated, update parameters
    if (disambiguatedContact) {
      plan.tasks.forEach((t) => {
        if (t.params && (t.params.contactName === "Ravi Sharma" || t.params.contactName === "Ravi")) {
          t.params.contactName = `${disambiguatedContact.name} (${disambiguatedContact.relationship})`;
          if (disambiguatedContact.phoneNumber) {
            t.params.phone = disambiguatedContact.phoneNumber;
          }
        }
      });
    }

    const validation = validatePlan(plan);
    if (!validation.valid) {
      showToast(`Safety check: ${validation.errors.join(", ")}`, "error");
      return;
    }

    // Start Orchestrator
    const wf = await globalOrchestrator.startPlan(plan);
    setActiveWorkflow(wf);
    setActiveTab("execution");
    setSpokenFeedback("Starting your plan step by step.");
    speak("Starting your plan step by step.");
  };

  // Approval Handlers
  const handleApprove = () => {
    if (!approvalModalData) return;
    const { taskId, actionTitle } = approvalModalData;
    globalEventBus.publish(AppEventType.APPROVAL_GRANTED, {
      taskId,
      actionType: actionTitle,
      summary: "Approved by user via Senior Safety Modal",
      timestamp: Date.now(),
    });
    setApprovalModalData(null);
    showToast("Approval granted.", "success");
  };

  const handleDenyApproval = () => {
    if (!approvalModalData) return;
    const { taskId, actionTitle } = approvalModalData;
    globalEventBus.publish(AppEventType.APPROVAL_DENIED, {
      taskId,
      actionType: actionTitle,
      summary: "User denied approval via Senior Safety Modal",
      timestamp: Date.now(),
    });
    setApprovalModalData(null);
    showToast("Action cancelled by user.", "warning");
  };

  // Integration statuses for Settings Screen
  const integrationStatuses: IntegrationStatus[] = useMemo(() => {
    const list = globalAdapterRegistry.getAllAdapters();
    return list.map((a) => ({
      name: a.id.toUpperCase() + " ADAPTER",
      type: a.id,
      mode: a.mode,
      description:
        a.mode === "REAL"
          ? "Connected to real device hardware (Webcam/Audio)"
          : "Safe simulated senior sandbox (Zero unsolicited external charges)",
    }));
  }, []);

  return (
    <div className="min-h-screen bg-brand-warm flex flex-col justify-between selection:bg-brand-violet-light">
      {/* Top App Header */}
      <header className="bg-brand-navy text-white px-6 py-4 shadow-md sticky top-0 z-20">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-2xl" role="img" aria-label="SARA logo">
              👵🏽
            </span>
            <div>
              <span className="font-extrabold text-xl tracking-tight text-white block">
                SARA
              </span>
              <span className="text-[11px] font-medium text-slate-300 block -mt-0.5">
                Senior Voice Action Agent
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <Link
              href="/dev"
              className="text-xs font-semibold text-slate-300 hover:text-white underline decoration-slate-500 underline-offset-4"
              title="Open Developer Inspection Panel"
            >
              Dev Panel (/dev)
            </Link>
            <DemoModeBadge />
          </div>
        </div>
      </header>

      {/* Main Screen Body */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 mt-2">
        {activeTab === "home" && (
          <HomeScreen
            language={settings.language}
            onLanguageChange={(lang) => {
              setSettings((s) => {
                const next = { ...s, language: lang };
                saraRepository.settings.updateSettings({ language: lang });
                return next;
              });
            }}
            isListening={isListening}
            onToggleMic={toggleListening}
            transcript={transcript}
            onTranscriptChange={setTranscript}
            spokenFeedback={spokenFeedback}
            onExecutePlan={handleExecuteTranscript}
            isProcessing={isProcessing}
            activeWorkflowRunning={
              activeWorkflow?.status === "InProgress" ||
              activeWorkflow?.status === "AwaitingApproval"
            }
            onViewActiveWorkflow={() => setActiveTab("execution")}
            onSelectPrompt={(text) => setTranscript(text)}
            onPauseWorkflow={() => globalOrchestrator.pauseWorkflow()}
            onCancelWorkflow={() => globalOrchestrator.cancelWorkflow("User stopped")}
          />
        )}

        {activeTab === "execution" && (
          <ExecutionScreen
            workflow={activeWorkflow}
            onPause={() => globalOrchestrator.pauseWorkflow()}
            onResume={() => globalOrchestrator.resumeWorkflow()}
            onCancel={() => globalOrchestrator.cancelWorkflow("User cancelled from UI")}
            onBackToHome={() => setActiveTab("home")}
          />
        )}

        {activeTab === "history" && (
          <HistoryScreen
            workflows={historyWorkflows}
            onRetryWorkflow={(wf) => {
              setTranscript((wf as any).userGoal || "");
              setActiveTab("home");
              showToast("Loaded request into Home screen.", "info");
            }}
            onSelectWorkflow={(wf) => {
              setActiveWorkflow(wf);
              setActiveTab("execution");
            }}
            onClearHistory={async () => {
              await saraRepository.workflows.clear();
              setHistoryWorkflows([]);
              showToast("History cleared.", "info");
            }}
          />
        )}

        {activeTab === "settings" && (
          <SettingsScreen
            settings={settings}
            onUpdateSettings={async (newVals) => {
              const updated = await saraRepository.settings.updateSettings(newVals);
              setSettings(updated);
              showToast("Preferences saved.", "success");
            }}
            integrations={integrationStatuses}
            onClearDemoData={async () => {
              await saraRepository.clearDemoData();
              const defaults = await saraRepository.settings.getSettings();
              setSettings(defaults);
              await refreshHistory();
              setActiveWorkflow(null);
              showToast("Demo data reset to initial defaults.", "info");
            }}
          />
        )}
      </main>

      {/* Senior Bottom Navigation Bar */}
      <nav
        aria-label="Main screen navigation"
        className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-md border-t border-slate-200 py-2.5 px-4 shadow-lg"
      >
        <div className="max-w-md mx-auto grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("home")}
            className={`min-h-[56px] flex flex-col items-center justify-center rounded-2xl transition-all ${
              activeTab === "home"
                ? "bg-brand-violet-bg text-brand-violet-dark font-bold border-2 border-brand-violet"
                : "text-slate-600 hover:bg-slate-100 font-medium"
            }`}
          >
            <span className="text-xl">🎙️</span>
            <span className="text-xs mt-0.5">Home</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`min-h-[56px] flex flex-col items-center justify-center rounded-2xl transition-all ${
              activeTab === "history"
                ? "bg-brand-violet-bg text-brand-violet-dark font-bold border-2 border-brand-violet"
                : "text-slate-600 hover:bg-slate-100 font-medium"
            }`}
          >
            <span className="text-xl">📋</span>
            <span className="text-xs mt-0.5">History</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`min-h-[56px] flex flex-col items-center justify-center rounded-2xl transition-all ${
              activeTab === "settings"
                ? "bg-brand-violet-bg text-brand-violet-dark font-bold border-2 border-brand-violet"
                : "text-slate-600 hover:bg-slate-100 font-medium"
            }`}
          >
            <span className="text-xl">⚙️</span>
            <span className="text-xs mt-0.5">Settings</span>
          </button>
        </div>
      </nav>

      {/* Active Call Simulation Overlay */}
      {activeCallSim && (
        <div className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <CallScreen
            contactName={activeCallSim.contactName}
            phoneNumber={activeCallSim.phoneNumber}
            onEndCall={() => {
              setActiveCallSim(null);
            }}
          />
        </div>
      )}

      {/* Demo Camera View Overlay */}
      {showDemoCamera && (
        <div className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <DemoCameraView
            onCapture={(imageData) => {
              setShowDemoCamera(false);
              setCameraModalData({
                isOpen: true,
                photoUrl: imageData,
              });
            }}
            onCancel={() => setShowDemoCamera(false)}
          />
        </div>
      )}

      {/* Safety Approval Modal */}
      {approvalModalData && (
        <ApprovalModal
          isOpen={approvalModalData.isOpen}
          actionTitle={approvalModalData.actionTitle}
          recipientName={approvalModalData.recipientName}
          recipientContact={approvalModalData.recipientContact}
          messageContent={approvalModalData.messageContent}
          attachmentUrl={approvalModalData.attachmentUrl}
          attachmentName={approvalModalData.attachmentName}
          onApprove={handleApprove}
          onCancel={handleDenyApproval}
        />
      )}

      {/* Contact Disambiguation Modal */}
      {contactModalData && (
        <ContactSelectionModal
          isOpen={contactModalData.isOpen}
          searchQuery={contactModalData.searchQuery}
          contacts={contactModalData.contacts}
          onSelectContact={(contact) => {
            const cb = contactModalData.resolveCallback;
            setContactModalData(null);
            if (cb) cb(contact);
          }}
          onCancel={() => setContactModalData(null)}
        />
      )}

      {/* Camera / Photo Preview Modal */}
      {cameraModalData && (
        <CameraPreviewModal
          isOpen={cameraModalData.isOpen}
          photoUrl={cameraModalData.photoUrl}
          onConfirmShare={() => {
            setCameraModalData(null);
            showToast("Photo confirmed for email attachment.", "success");
          }}
          onRetake={() => {
            setCameraModalData(null);
            showToast("You can retake photo from the camera.", "info");
          }}
          onDiscard={() => {
            setCameraModalData(null);
            showToast("Photo discarded.", "info");
          }}
        />
      )}

      {/* Toast Notification Banner */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
