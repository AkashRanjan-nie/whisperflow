"use client";

import React, { useState } from "react";
import { DemoModeBadge } from "../ui/DemoModeBadge";
import { Button } from "../ui/Button";

export interface EmailSimProps {
  recipientEmail?: string;
  recipientName?: string;
  subject?: string;
  body?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  onApproveAndSend?: (finalSubject: string, finalBody: string) => void;
  onCancel?: () => void;
  deliveryStatus?: "draft" | "pending_approval" | "sent";
  className?: string;
}

export const EmailSim: React.FC<EmailSimProps> = ({
  recipientEmail = "surbhi@example.com",
  recipientName = "Surbhi",
  subject = "Photo from Home - SARA",
  body = "Dear Surbhi, please find attached the selfie photo I took just now. I have reached home safely.",
  attachmentUrl,
  attachmentName = "selfie.jpg",
  onApproveAndSend,
  onCancel,
  deliveryStatus = "draft",
  className = "",
}) => {
  const [currentSubject, setCurrentSubject] = useState(subject);
  const [currentBody, setCurrentBody] = useState(body);
  const [status, setStatus] = useState<"draft" | "pending_approval" | "sent">(deliveryStatus);

  const handleSend = () => {
    setStatus("sent");
    if (onApproveAndSend) {
      onApproveAndSend(currentSubject, currentBody);
    }
  };

  return (
    <div
      role="region"
      aria-label="Simulated Email Client"
      className={`max-w-md w-full mx-auto bg-white rounded-3xl overflow-hidden shadow-2xl border-2 border-slate-300 flex flex-col min-h-[520px] ${className}`}
    >
      {/* Email Header */}
      <div className="bg-slate-900 text-white p-4 flex items-center justify-between shadow-md">
        <div className="flex items-center space-x-2.5">
          <span className="text-2xl">✉️</span>
          <div>
            <h3 className="font-bold text-base leading-tight">Simulated Email Client</h3>
            <p className="text-[11px] text-slate-300">Outgoing Mail Sandbox</p>
          </div>
        </div>
        <DemoModeBadge />
      </div>

      {/* Senior Safety Notice */}
      <div className="bg-amber-100/90 text-amber-900 border-b border-amber-200 px-4 py-2 text-xs flex items-center justify-between">
        <span>🔒 Demo Sandbox: No real external emails are sent.</span>
        <span className="font-bold text-[10px] bg-amber-200 text-amber-950 px-2 py-0.5 rounded-full uppercase">
          Simulated
        </span>
      </div>

      {/* Form Content */}
      <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-slate-50/50">
        {/* Recipient */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700 block">To:</label>
          <div className="p-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-brand-navy flex items-center justify-between">
            <span>
              {recipientName} &lt;{recipientEmail}&gt;
            </span>
            <span className="text-[10px] bg-violet-100 text-brand-violet-dark px-2 py-0.5 rounded-md font-bold">
              Verified Contact
            </span>
          </div>
        </div>

        {/* Subject */}
        <div className="space-y-1">
          <label htmlFor="email-subject-input" className="text-xs font-bold text-slate-700 block">
            Subject:
          </label>
          <input
            id="email-subject-input"
            type="text"
            value={currentSubject}
            onChange={(e) => setCurrentSubject(e.target.value)}
            disabled={status === "sent"}
            className="w-full p-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:border-brand-violet focus:ring-1 focus:ring-brand-violet outline-none font-medium"
          />
        </div>

        {/* Body */}
        <div className="space-y-1">
          <label htmlFor="email-body-input" className="text-xs font-bold text-slate-700 block">
            Email Message:
          </label>
          <textarea
            id="email-body-input"
            rows={4}
            value={currentBody}
            onChange={(e) => setCurrentBody(e.target.value)}
            disabled={status === "sent"}
            className="w-full p-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:border-brand-violet focus:ring-1 focus:ring-brand-violet outline-none font-medium resize-none leading-relaxed"
          />
        </div>

        {/* Attachment Preview */}
        {attachmentUrl && (
          <div className="space-y-1.5 pt-1">
            <span className="text-xs font-bold text-slate-700 block">
              Attachment Preview ({attachmentName}):
            </span>
            <div className="p-2 bg-white border border-slate-300 rounded-2xl flex items-center gap-3 shadow-xs">
              <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-900 border border-slate-300 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={attachmentUrl}
                  alt={attachmentName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 text-xs">
                <p className="font-bold text-slate-800">{attachmentName}</p>
                <p className="text-[11px] text-slate-500">Image Attachment (Selfie Photo)</p>
                <span className="inline-block mt-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                  ✓ Ready to attach
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Delivery Status Indicator */}
        {status === "sent" && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-2xl text-xs text-emerald-900 flex items-center gap-2">
            <span className="text-base">✓</span>
            <div>
              <p className="font-bold">Email Delivered to Simulated Outbox</p>
              <p className="text-[11px] text-emerald-700">
                Logged to SARA event bus. Status: <strong className="uppercase">Simulated</strong>.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Approval & Send Actions */}
      <div className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} className="text-xs py-2 px-3">
            Cancel
          </Button>
        )}

        <Button
          variant="primary"
          onClick={handleSend}
          disabled={status === "sent"}
          className="flex-1 text-sm font-bold py-3 rounded-xl shadow-md flex items-center justify-center gap-2"
        >
          <span>📧</span>
          {status === "sent" ? "Sent (Simulated)" : "Approve & Send Email (Simulated)"}
        </Button>
      </div>
    </div>
  );
};
