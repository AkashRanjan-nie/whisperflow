import React from "react";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  elevation?: "none" | "low" | "medium";
  className?: string;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({
  children,
  elevation = "low",
  className = "",
  onClick,
  ...props
}) => {
  const elevationClasses = {
    none: "border border-sara-warm-border shadow-none",
    low: "border-2 border-sara-warm-border shadow-sm hover:shadow-md",
    medium: "border-2 border-sara-warm-border shadow-md hover:shadow-lg",
  }[elevation];

  const clickableClasses = onClick
    ? "cursor-pointer active:scale-[0.99] transition-transform duration-100 motion-reduce:transition-none"
    : "";

  return (
    <div
      onClick={onClick}
      className={`bg-sara-warm-surface rounded-3xl p-6 text-sara-warm-text ${elevationClasses} ${clickableClasses} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
