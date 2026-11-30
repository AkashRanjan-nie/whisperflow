"use client";

import React, { useState } from "react";
import {
  Button,
  MicButton,
  StatusBadge,
  DemoModeBadge,
  Card,
  Modal,
  ProgressBar,
  TaskRow,
  LanguageSelect,
  Toggle,
  Slider,
  Toast,
} from "../../components/ui";
import { SupportedLanguageCode } from "../../types/common";
import { VoiceState } from "../../voice/types";

export default function DesignCheckPage() {
  const [baseFontSize, setBaseFontSize] = useState(20);
  const [selectedLang, setSelectedLang] = useState<SupportedLanguageCode>("en-IN");
  const [micState, setMicState] = useState<VoiceState>("idle");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toggleVal, setToggleVal] = useState(true);
  const [sliderVal, setSliderVal] = useState(0.9);
  const [progressVal, setProgressVal] = useState(65);
  const [showToast, setShowToast] = useState(false);

  const updateFontSize = (newSize: number) => {
    setBaseFontSize(newSize);
    if (typeof document !== "undefined") {
      document.documentElement.style.setProperty(
        "--sara-base-font-size",
        `${newSize}px`
      );
    }
  };

  return (
    <main className="min-h-screen bg-sara-warm p-6 sm:p-12 max-w-5xl mx-auto space-y-12">
      {/* Header & Accessibility Controls */}
      <header className="space-y-4 pb-6 border-b-2 border-sara-warm-border">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-senior-2xl font-black text-sara-navy">
              SARA Design System Showcase
            </h1>
            <p className="text-senior-base text-sara-warm-muted">
              Senior Accessibility Verification (Layer 6) • WCAG AA Compliance
            </p>
          </div>
          <DemoModeBadge />
        </div>

        {/* Live Senior Text Size Controller */}
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-sara-warm-surface border-2 border-sara-warm-border">
          <span className="font-bold text-sara-navy">Base Text Scale:</span>
          {[20, 22, 24].map((size) => (
            <button
              key={size}
              onClick={() => updateFontSize(size)}
              className={`px-4 py-2 rounded-xl font-bold min-h-touch min-w-touch transition-colors ${
                baseFontSize === size
                  ? "bg-sara-navy text-white ring-2 ring-sara-navy"
                  : "bg-sara-warm-subtle text-sara-navy hover:bg-sara-warm-border"
              }`}
            >
              {size}px {size === 20 ? "(Default)" : size === 24 ? "(Large)" : ""}
            </button>
          ))}
        </div>
      </header>

      {/* 1. Buttons */}
      <section className="space-y-4">
        <h2 className="text-senior-xl font-extrabold text-sara-navy">
          1. Buttons (Touch Targets ≥ 56px)
        </h2>
        <div className="flex flex-wrap gap-4 items-center">
          <Button variant="primary" onClick={() => setShowToast(true)}>
            Primary Action (Show Toast)
          </Button>
          <Button variant="secondary" onClick={() => setIsModalOpen(true)}>
            Secondary Action (Open Modal)
          </Button>
          <Button variant="danger">Danger Action</Button>
          <Button variant="primary" disabled>
            Disabled Button
          </Button>
        </div>
      </section>

      {/* 2. MicButton States */}
      <section className="space-y-4">
        <h2 className="text-senior-xl font-extrabold text-sara-navy">
          2. Voice Action MicButton
        </h2>
        <div className="flex flex-wrap gap-6 items-center p-6 bg-sara-warm-surface rounded-3xl border-2 border-sara-warm-border">
          <div className="flex flex-col items-center gap-2">
            <MicButton state="idle" onClick={() => setMicState("listening")} />
            <span className="text-xs font-bold text-sara-warm-muted">Idle</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <MicButton state="listening" onClick={() => setMicState("processing")} />
            <span className="text-xs font-bold text-sara-violet">Listening</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <MicButton state="processing" onClick={() => setMicState("speaking")} />
            <span className="text-xs font-bold text-amber-700">Processing</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <MicButton state="speaking" onClick={() => setMicState("idle")} />
            <span className="text-xs font-bold text-emerald-700">Speaking</span>
          </div>
          <div className="ml-auto text-senior-base text-sara-warm-muted max-w-xs">
            Interactive: Click any button to cycle states. Respects prefers-reduced-motion.
          </div>
        </div>
      </section>

      {/* 3. Status Badges */}
      <section className="space-y-4">
        <h2 className="text-senior-xl font-extrabold text-sara-navy">
          3. Status Badges (Color + Text + Icon)
        </h2>
        <div className="flex flex-wrap gap-3">
          <StatusBadge status="Pending" />
          <StatusBadge status="Running" />
          <StatusBadge status="AwaitingApproval" />
          <StatusBadge status="Completed" />
          <StatusBadge status="Failed" />
          <StatusBadge status="Cancelled" />
        </div>
      </section>

      {/* 4. Task Row Items */}
      <section className="space-y-4">
        <h2 className="text-senior-xl font-extrabold text-sara-navy">
          4. Task Rows (Action Item Overview)
        </h2>
        <div className="space-y-3">
          <TaskRow
            actionType="CALL_CONTACT"
            title="Call Ravi Sharma"
            description="Initiates simulated phone call to +91 98765 43210 (Son)"
            status="Completed"
          />
          <TaskRow
            actionType="PREPARE_WHATSAPP_MESSAGE"
            title="Prepare WhatsApp for Ravi Sharma"
            description="Draft: 'I reached home safely and had tea'"
            status="Running"
          />
          <TaskRow
            actionType="SEND_WHATSAPP_MESSAGE"
            title="Send WhatsApp Message"
            description="Awaiting explicit senior consent before dispatching"
            status="AwaitingApproval"
            requiresApproval={true}
          />
          <TaskRow
            actionType="CAPTURE_PHOTO"
            title="Take Selfie Photo"
            description="Front camera capture with senior preview"
            status="Pending"
          />
        </div>
      </section>

      {/* 5. Inputs & Controls */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card elevation="low" className="space-y-6">
          <h3 className="text-senior-xl font-extrabold text-sara-navy">
            Language & Speech Pacing
          </h3>
          <LanguageSelect
            value={selectedLang}
            onChange={(l) => setSelectedLang(l)}
          />
          <Slider
            label="Speech Voice Speed / आवाज़ की गति"
            min={0.7}
            max={1.2}
            step={0.05}
            value={sliderVal}
            onChange={(v) => setSliderVal(v)}
            valueFormatter={(v) => `${v.toFixed(2)}x`}
          />
        </Card>

        <Card elevation="low" className="space-y-6">
          <h3 className="text-senior-xl font-extrabold text-sara-navy">
            Accessibility Toggles
          </h3>
          <Toggle
            label="Large Text Mode / बड़े अक्षर"
            description="Enforces 24px base font for easier reading"
            checked={toggleVal}
            onChange={(c) => {
              setToggleVal(c);
              updateFontSize(c ? 24 : 20);
            }}
          />
          <ProgressBar
            value={progressVal}
            label="Workflow Completion Progress"
          />
          <div className="flex gap-2">
            <Button
              size="default"
              variant="secondary"
              onClick={() => setProgressVal(Math.max(0, progressVal - 20))}
            >
              -20%
            </Button>
            <Button
              size="default"
              variant="secondary"
              onClick={() => setProgressVal(Math.min(100, progressVal + 20))}
            >
              +20%
            </Button>
          </div>
        </Card>
      </section>

      {/* Modal Dialog */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Confirm WhatsApp Message"
        description="Please confirm you would like SARA to send this message on your behalf."
        confirmLabel="Yes, Send Message"
        onConfirm={() => {
          setIsModalOpen(false);
          setShowToast(true);
        }}
      >
        <div className="p-4 rounded-2xl bg-sara-warm-subtle border border-sara-warm-border space-y-2">
          <p className="font-bold text-sara-navy">To: Ravi Sharma (Son)</p>
          <p className="italic text-sara-warm-text">
            &quot;I reached home safely and had tea.&quot;
          </p>
        </div>
      </Modal>

      {/* Toast Notification */}
      {showToast && (
        <Toast
          type="success"
          message="WhatsApp message simulated and delivered to demo sandbox!"
          onClose={() => setShowToast(false)}
        />
      )}
    </main>
  );
}
