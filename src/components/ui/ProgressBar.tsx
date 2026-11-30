import React from "react";

export interface ProgressBarProps {
  value: number; // 0 to 100
  label?: string;
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  label = "Action progress",
  className = "",
}) => {
  const clampedValue = Math.min(100, Math.max(0, value));

  return (
    <div className={`w-full space-y-2 ${className}`}>
      <div className="flex justify-between items-center text-senior-base font-semibold text-sara-warm-muted">
        <span>{label}</span>
        <span aria-hidden="true">{Math.round(clampedValue)}%</span>
      </div>
      <div
        className="w-full h-5 bg-sara-warm-subtle rounded-full overflow-hidden border border-sara-warm-border p-0.5"
        role="progressbar"
        aria-valuenow={clampedValue}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div
          className="h-full bg-sara-violet rounded-full transition-all duration-300 ease-out motion-reduce:transition-none"
          style={{ width: `${clampedValue}%` }}
        />
      </div>
    </div>
  );
};
