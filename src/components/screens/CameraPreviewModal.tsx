"use client";

import React from "react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";

export interface CameraPreviewModalProps {
  isOpen: boolean;
  photoUrl: string | null;
  onConfirmShare: () => void;
  onRetake: () => void;
  onDiscard: () => void;
}

export const CameraPreviewModal: React.FC<CameraPreviewModalProps> = ({
  isOpen,
  photoUrl,
  onConfirmShare,
  onRetake,
  onDiscard,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onDiscard}
      title="Review Your Photo"
    >
      <div className="space-y-5">
        <p className="text-base text-slate-700">
          Here is the photo SARA captured. Would you like to use this photo or take another one?
        </p>

        {/* Photo view */}
        <div className="rounded-2xl overflow-hidden border-2 border-slate-300 bg-slate-950 flex items-center justify-center min-h-[16rem]">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl}
              alt="Captured selfie preview"
              className="max-h-72 w-auto object-contain"
            />
          ) : (
            <div className="p-8 text-center text-slate-400">
              <span className="text-3xl block mb-2">📷</span>
              <p className="text-sm">No photo available</p>
            </div>
          )}
        </div>

        {/* Explicit confirmation buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Button
            variant="primary"
            size="large"
            onClick={onConfirmShare}
            className="flex-1 font-bold text-base py-3.5"
            disabled={!photoUrl}
          >
            ✓ Use This Photo
          </Button>
          <Button
            variant="secondary"
            size="large"
            onClick={onRetake}
            className="flex-1 font-semibold text-base py-3.5"
          >
            🔄 Take Another
          </Button>
          <Button
            variant="danger"
            size="large"
            onClick={onDiscard}
            className="sm:w-auto font-semibold text-base py-3.5"
          >
            Discard
          </Button>
        </div>
      </div>
    </Modal>
  );
};
