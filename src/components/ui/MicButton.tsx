import React from "react";
import { VoiceState } from "../../voice/types";

export interface MicButtonProps {
  state?: VoiceState;
  onClick?: () => void;
  disabled?: boolean;
  size?: "default" | "large";
  className?: string;
}

export const MicButton: React.FC<MicButtonProps> = ({
  state = "idle",
  onClick,
  disabled = false,
  size = "default",
  className = "",
}) => {
  const isListening = state === "listening";
  const isProcessing = state === "processing";
  const isSpeaking = state === "speaking";

  const sizeClasses = {
    default: "w-24 h-24",
    large: "w-32 h-32",
  }[size];

  const stateColors = {
    idle: "bg-sara-navy text-white hover:bg-sara-navy-light shadow-lg hover:shadow-xl",
    listening: "bg-sara-violet text-white shadow-xl ring-8 ring-sara-violet-subtle animate-pulse motion-reduce:animate-none",
    processing: "bg-amber-600 text-white shadow-lg ring-4 ring-amber-200",
    speaking: "bg-emerald-700 text-white shadow-lg ring-4 ring-emerald-200",
  }[state];

  const ariaLabel = {
    idle: "Tap to talk to SARA",
    listening: "SARA is listening. Speak your request now.",
    processing: "SARA is processing your request. Please wait.",
    speaking: "SARA is speaking.",
  }[state];

  return (
    <div className="relative inline-flex items-center justify-center">
      {/* Visual audio wave ring for listening state */}
      {isListening && (
        <span
          className="absolute inset-0 rounded-full bg-sara-violet-light opacity-30 animate-ping motion-reduce:hidden"
          aria-hidden="true"
        />
      )}

      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-pressed={isListening}
        aria-live="polite"
        className={`relative inline-flex items-center justify-center rounded-full transition-all duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sara-violet focus-visible:ring-offset-4 disabled:opacity-50 disabled:cursor-not-allowed select-none ${sizeClasses} ${stateColors} ${className}`}
      >
        {/* State-specific SVG Icon */}
        {isListening ? (
          // Listening Active Wave
          <svg
            className="w-10 h-10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" x2="12" y1="19" y2="22" />
          </svg>
        ) : isProcessing ? (
          // Processing Spinner
          <svg
            className="w-10 h-10 animate-spin motion-reduce:animate-none"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
          </svg>
        ) : isSpeaking ? (
          // Speaking Volume Waves
          <svg
            className="w-10 h-10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
        ) : (
          // Idle Standard Microphone
          <svg
            className="w-10 h-10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" x2="12" y1="19" y2="22" />
          </svg>
        )}
      </button>
    </div>
  );
};
