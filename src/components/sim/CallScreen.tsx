"use client";

import React, { useState, useEffect } from "react";
import { AppEventType, CallEndedPayload } from "../../types/event";
import { globalEventBus } from "../../core/eventBus";
import { DemoModeBadge } from "../ui/DemoModeBadge";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

export interface CallScreenProps {
  contactName: string;
  phoneNumber?: string;
  avatarUrl?: string;
  relationship?: string;
  onEndCall?: (durationSeconds: number) => void;
  className?: string;
}

export const CallScreen: React.FC<CallScreenProps> = ({
  contactName,
  phoneNumber = "+91 98765 43210",
  avatarUrl,
  relationship,
  onEndCall,
  className = "",
}) => {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleEndCall = () => {
    const payload: CallEndedPayload = {
      contactId: contactName,
      durationSeconds: seconds,
      callOutcome: "completed",
    };

    // Publish the real CALL_ENDED event to EventBus for Layer 3 orchestrator gating
    globalEventBus.publish(AppEventType.CALL_ENDED, payload);

    if (onEndCall) {
      onEndCall(seconds);
    }
  };

  return (
    <div
      role="region"
      aria-label="Simulated Phone Call"
      className={`max-w-md w-full mx-auto bg-slate-900 text-white rounded-3xl p-6 shadow-2xl flex flex-col items-center justify-between min-h-[460px] relative overflow-hidden ${className}`}
    >
      {/* Top Bar with Demo Mode Badge */}
      <div className="w-full flex items-center justify-between pb-4 border-b border-slate-800">
        <DemoModeBadge />
        <span className="text-xs uppercase tracking-widest text-emerald-400 font-bold flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          Simulated Call Active
        </span>
      </div>

      {/* Center Contact Info & Running Timer */}
      <div className="flex flex-col items-center text-center space-y-3 py-6">
        <div className="w-24 h-24 rounded-full bg-slate-800 border-4 border-slate-700 flex items-center justify-center text-3xl shadow-inner overflow-hidden">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt={contactName} className="w-full h-full object-cover" />
          ) : (
            <span>👤</span>
          )}
        </div>

        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">{contactName}</h2>
          {relationship && (
            <p className="text-sm font-semibold text-violet-300">{relationship}</p>
          )}
          <p className="text-xs text-slate-400 mt-0.5">{phoneNumber}</p>
        </div>

        <div className="pt-2">
          <span className="text-3xl font-mono font-extrabold tracking-wider text-slate-200">
            {formatTimer(seconds)}
          </span>
          <p className="text-[11px] text-slate-400 mt-1">Talking on Simulated Line</p>
        </div>
      </div>

      {/* Notice Banner */}
      <div className="w-full bg-slate-800/80 rounded-2xl p-3 text-center border border-slate-700">
        <p className="text-xs text-slate-300">
          Tap <strong className="text-white">"End Call"</strong> below to hang up. SARA will automatically resume the next step in your plan.
        </p>
      </div>

      {/* Bottom End Call Action */}
      <div className="w-full pt-4">
        <Button
          variant="danger"
          size="large"
          onClick={handleEndCall}
          className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-2xl shadow-lg flex items-center justify-center gap-2"
        >
          <svg
            className="w-6 h-6 rotate-[135deg]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
          End Call
        </Button>
      </div>
    </div>
  );
};
