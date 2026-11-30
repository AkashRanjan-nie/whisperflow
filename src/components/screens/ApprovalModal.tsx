"use client";

import React from "react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";

export interface ApprovalModalProps {
  isOpen: boolean;
  actionTitle: string;
  recipientName?: string;
  recipientContact?: string;
  messageContent?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  onApprove: () => void;
  onCancel: () => void;
}

export const ApprovalModal: React.FC<ApprovalModalProps> = ({
  isOpen,
  actionTitle,
  recipientName,
  recipientContact,
  messageContent,
  attachmentUrl,
  attachmentName,
  onApprove,
  onCancel,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title="SARA Needs Your Approval"
    >
      <div className="space-y-5">
        {/* Safety explainer */}
        <p className="text-base text-slate-700 leading-normal">
          SARA is ready to perform the following action. Because this contacts someone outside, please verify before sending:
        </p>

        {/* Action card */}
        <div className="bg-amber-50/80 border-2 border-amber-300 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">⚠️</span>
            <h4 className="text-base font-bold text-amber-950">{actionTitle}</h4>
          </div>

          {recipientName && (
            <div className="text-sm">
              <span className="font-semibold text-slate-600 block">Recipient:</span>
              <span className="text-base font-bold text-brand-navy">
                {recipientName} {recipientContact ? `(${recipientContact})` : ""}
              </span>
            </div>
          )}

          {messageContent && (
            <div className="text-sm">
              <span className="font-semibold text-slate-600 block">Message:</span>
              <p className="p-3 bg-white border border-amber-200 rounded-xl text-base text-brand-navy font-medium italic mt-1">
                "{messageContent}"
              </p>
            </div>
          )}

          {attachmentUrl && (
            <div className="text-sm">
              <span className="font-semibold text-slate-600 block mb-1">
                Attachment ({attachmentName || "Photo"}):
              </span>
              <div className="rounded-xl overflow-hidden border border-amber-300 max-h-48 bg-slate-900 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={attachmentUrl}
                  alt={attachmentName || "Attachment preview"}
                  className="max-h-48 object-contain"
                />
              </div>
            </div>
          )}
        </div>

        {/* Safety Note */}
        <p className="text-xs text-slate-500 italic">
          Nothing will be sent until you tap "Yes, Approve & Send".
        </p>

        {/* Large touch buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Button
            variant="primary"
            size="large"
            onClick={onApprove}
            className="flex-1 text-base font-bold py-4"
          >
            ✓ Yes, Approve & Send
          </Button>
          <Button
            variant="danger"
            size="large"
            onClick={onCancel}
            className="flex-1 text-base font-bold py-4"
          >
            ✗ Don't Send (Cancel)
          </Button>
        </div>
      </div>
    </Modal>
  );
};
