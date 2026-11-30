import React from "react";

export interface DemoModeBadgeProps {
  className?: string;
  size?: "default" | "small";
}

export const DemoModeBadge: React.FC<DemoModeBadgeProps> = ({
  className = "",
  size = "default",
}) => {
  const sizeClasses = {
    default: "text-sm px-3.5 py-1.5 gap-2",
    small: "text-xs px-2.5 py-1 gap-1.5",
  }[size];

  return (
    <div
      role="note"
      aria-label="Simulation Demo Mode - No real calls or messages will be dispatched"
      className={`inline-flex items-center font-bold tracking-wider rounded-full uppercase bg-amber-100 text-amber-900 border-2 border-amber-300 shadow-sm ${sizeClasses} ${className}`}
    >
      <span className="w-2.5 h-2.5 rounded-full bg-amber-600 animate-pulse motion-reduce:animate-none" aria-hidden="true" />
      <span>DEMO MODE • SIMULATED ONLY</span>
    </div>
  );
};
