import React from "react";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger";
  size?: "default" | "large";
  fullWidth?: boolean;
  children: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "default",
      fullWidth = false,
      className = "",
      disabled = false,
      children,
      ...props
    },
    ref
  ) => {
    // Base classes: minimum 56px touch target, rounded, bold readable text, visible focus ring
    const baseClasses =
      "inline-flex items-center justify-center font-bold tracking-wide rounded-2xl transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sara-violet disabled:opacity-50 disabled:cursor-not-allowed select-none min-h-touch min-w-touch px-6 py-3.5";

    const variantClasses = {
      primary:
        "bg-sara-navy text-white hover:bg-sara-navy-light active:bg-sara-navy-dark shadow-md",
      secondary:
        "bg-sara-warm-surface text-sara-navy border-2 border-sara-warm-border hover:bg-sara-warm-subtle active:bg-sara-warm-border shadow-sm",
      danger:
        "bg-red-700 text-white hover:bg-red-800 active:bg-red-900 shadow-md",
    }[variant];

    const sizeClasses = {
      default: "text-senior-base",
      large: "text-senior-lg py-4 px-8 min-h-[64px]",
    }[size];

    const widthClasses = fullWidth ? "w-full" : "";

    return (
      <button
        ref={ref}
        disabled={disabled}
        aria-disabled={disabled}
        className={`${baseClasses} ${variantClasses} ${sizeClasses} ${widthClasses} ${className}`.trim()}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
