"use client";

import React, { useState } from "react";
import { DemoModeBadge } from "../ui/DemoModeBadge";
import { Button } from "../ui/Button";

export interface WhatsAppSimProps {
  recipientName: string;
  recipientPhone?: string;
  initialMessage?: string;
  isApprovalRequired?: boolean;
  deliveryStatus?: "draft" | "pending_approval" | "sent" | "delivered";
  onApproveAndSend?: (finalMessage: string) => void;
  onCancel?: () => void;
  className?: string;
}

export const WhatsAppSim: React.FC<WhatsAppSimProps> = ({
  recipientName,
  recipientPhone = "+91 98765 43210",
  initialMessage = "I reached home safely.",
  isApprovalRequired = true,
  deliveryStatus = "draft",
  onApproveAndSend,
  onCancel,
  className = "",
}) => {
  const [message, setMessage] = useState(initialMessage);
  const [currentStatus, setCurrentStatus] = useState<"draft" | "pending_approval" | "sent" | "delivered">(
    deliveryStatus
  );

  const handleSend = () => {
    setCurrentStatus("sent");
    setTimeout(() => {
      setCurrentStatus("delivered");
    }, 1200);

    if (onApproveAndSend) {
      onApproveAndSend(message);
    }
  };

  return (
    <div
      role="region"
      aria-label="Simulated WhatsApp Messenger"
      className={`max-w-md w-full mx-auto bg-stone-100 rounded-3xl overflow-hidden shadow-2xl border-2 border-slate-300 flex flex-col min-h-[500px] ${className}`}
    >
      {/* WhatsApp Header */}
      <div className="bg-[#075E54] text-white p-4 flex items-center justify-between shadow-md">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-[#128C7E] flex items-center justify-center font-bold text-lg border border-emerald-300/40">
            {recipientName.charAt(0)}
          </div>
          <div>
            <h3 className="font-bold text-base leading-tight">{recipientName}</h3>
            <p className="text-[11px] text-emerald-100">{recipientPhone} • Online</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wide bg-amber-400 text-amber-950 px-2 py-0.5 rounded-full shadow-sm">
            Simulated Sandbox
          </span>
        </div>
      </div>

      {/* Notice Banner */}
      <div className="bg-amber-100/90 text-amber-900 border-b border-amber-200 px-4 py-2 text-xs flex items-center justify-between">
        <span>🔒 Demo Mode: No real WhatsApp messages are sent.</span>
        <DemoModeBadge />
      </div>

      {/* Chat Area */}
      <div className="flex-1 p-4 bg-[#E5DDD5] space-y-3 overflow-y-auto flex flex-col justify-end">
        {/* Timestamp */}
        <div className="text-center">
          <span className="bg-white/80 text-slate-500 text-[10px] font-semibold px-2.5 py-1 rounded-full uppercase tracking-wider shadow-xs">
            Today • Simulated Chat
          </span>
        </div>

        {/* Message Bubble */}
        <div className="self-end max-w-[85%] bg-[#DCF8C6] text-slate-900 rounded-2xl rounded-tr-xs p-3.5 shadow-sm space-y-1.5 border border-emerald-200">
          <p className="text-sm font-medium leading-relaxed">{message}</p>
          <div className="flex items-center justify-end space-x-1.5 text-[10px] text-slate-500">
            <span>{new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
            {currentStatus === "draft" && <span>📝 (Draft)</span>}
            {currentStatus === "pending_approval" && <span>⏳ (Awaiting Approval)</span>}
            {currentStatus === "sent" && <span className="font-bold text-slate-600">✓ (Simulated Sent)</span>}
            {currentStatus === "delivered" && (
              <span className="font-bold text-sky-600 flex items-center gap-0.5">
                ✓✓ <span className="text-[9px] uppercase tracking-wide font-extrabold bg-sky-100 text-sky-800 px-1 rounded">Simulated</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Composition & Senior Approval Hand-off Bar */}
      <div className="p-3 bg-white border-t border-slate-200 space-y-2">
        <label htmlFor="wa-message-input" className="text-xs font-bold text-slate-700 block">
          Message to {recipientName}:
        </label>
        <textarea
          id="wa-message-input"
          rows={2}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={currentStatus === "sent" || currentStatus === "delivered"}
          className="w-full p-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 outline-none resize-none"
        />

        <div className="flex items-center justify-between gap-2 pt-1">
          {onCancel && (
            <Button variant="secondary" onClick={onCancel} className="text-xs py-2 px-3">
              Cancel
            </Button>
          )}

          <Button
            variant="primary"
            onClick={handleSend}
            disabled={!message.trim() || currentStatus === "delivered"}
            className="flex-1 bg-[#25D366] hover:bg-[#128C7E] text-slate-950 font-bold text-sm py-2.5 rounded-xl shadow-md flex items-center justify-center gap-1.5"
          >
            <span>💬</span>
            {currentStatus === "delivered"
              ? "Delivered (Simulated)"
              : isApprovalRequired
              ? "Approve & Send (Simulated)"
              : "Send (Simulated)"}
          </Button>
        </div>
      </div>
    </div>
  );
};
