"use client";

import React, { useState, useRef } from "react";
import { DemoModeBadge } from "../ui/DemoModeBadge";
import { Button } from "../ui/Button";

// Default senior-friendly simulated SVG selfie data URL
export const DEFAULT_SAMPLE_IMAGE =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
      <rect width="400" height="400" fill="#f8fafc"/>
      <circle cx="200" cy="150" r="70" fill="#cbd5e1"/>
      <path d="M100 350 C100 240, 300 240, 300 350 Z" fill="#94a3b8"/>
      <circle cx="180" cy="140" r="8" fill="#475569"/>
      <circle cx="220" cy="140" r="8" fill="#475569"/>
      <path d="M175 170 Q200 190 225 170" stroke="#475569" stroke-width="4" fill="none" stroke-linecap="round"/>
      <text x="200" y="380" font-family="sans-serif" font-size="14" font-weight="bold" fill="#334155" text-anchor="middle">SARA Senior Selfie (Demo Simulation)</text>
    </svg>`
  );

export interface DemoCameraViewProps {
  onCapture: (imageDataUrl: string) => void;
  onCancel?: () => void;
  className?: string;
}

export const DemoCameraView: React.FC<DemoCameraViewProps> = ({
  onCapture,
  onCancel,
  className = "",
}) => {
  const [selectedImage, setSelectedImage] = useState<string>(DEFAULT_SAMPLE_IMAGE);
  const [isCustomUploaded, setIsCustomUploaded] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setSelectedImage(reader.result);
          setIsCustomUploaded(true);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleConfirm = () => {
    onCapture(selectedImage);
  };

  return (
    <div
      role="region"
      aria-label="Demo Camera View"
      className={`max-w-md w-full mx-auto bg-slate-950 text-white rounded-3xl overflow-hidden shadow-2xl border-2 border-slate-800 flex flex-col min-h-[500px] ${className}`}
    >
      {/* Top Status Bar */}
      <div className="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-xl">📷</span>
          <div>
            <h3 className="font-bold text-sm text-white leading-tight">Demo Camera View</h3>
            <p className="text-[11px] text-slate-400">Fallback Camera Simulator</p>
          </div>
        </div>
        <DemoModeBadge />
      </div>

      {/* Senior Help Notice */}
      <div className="bg-slate-900/80 px-4 py-2 border-b border-slate-800 text-xs text-slate-300 flex items-center justify-between">
        <span>No real camera detected or allowed. Using senior demo mode.</span>
      </div>

      {/* Viewfinder Preview */}
      <div className="flex-1 p-4 flex flex-col items-center justify-center space-y-4">
        <div className="relative w-64 h-64 rounded-3xl overflow-hidden border-4 border-slate-700 bg-slate-900 shadow-inner flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selectedImage}
            alt="Camera Viewfinder Preview"
            className="w-full h-full object-cover"
          />

          {/* Camera Crosshair Grid */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-48 h-48 border border-white/20 rounded-2xl" />
          </div>

          {/* Overlay Tag */}
          <div className="absolute bottom-2 left-2 right-2 text-center">
            <span className="text-[10px] uppercase font-bold tracking-wider bg-slate-950/80 text-white px-2 py-0.5 rounded-full">
              {isCustomUploaded ? "Custom Photo Uploaded" : "Sample Selfie Active"}
            </span>
          </div>
        </div>

        {/* Upload Custom Photo Option */}
        <div className="flex items-center gap-2">
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            onChange={handleFileUpload}
            className="hidden"
            id="demo-camera-upload"
          />
          <Button
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
            className="text-xs py-2 px-3 bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
          >
            📁 Choose Photo from Device
          </Button>

          {isCustomUploaded && (
            <button
              type="button"
              onClick={() => {
                setSelectedImage(DEFAULT_SAMPLE_IMAGE);
                setIsCustomUploaded(false);
              }}
              className="text-xs text-slate-400 hover:text-slate-200 underline"
            >
              Reset to Sample
            </button>
          )}
        </div>
      </div>

      {/* Bottom Shutter & Controls */}
      <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-3">
        {onCancel && (
          <Button
            variant="secondary"
            onClick={onCancel}
            className="text-xs py-3 px-4 bg-slate-800 border-slate-700 text-slate-300"
          >
            Cancel
          </Button>
        )}

        <Button
          variant="primary"
          onClick={handleConfirm}
          className="flex-1 text-sm font-bold py-3.5 bg-violet-600 hover:bg-violet-700 text-white rounded-2xl shadow-lg flex items-center justify-center gap-2"
        >
          <span className="text-lg">📸</span>
          Capture This Photo (Simulated)
        </Button>
      </div>
    </div>
  );
};
