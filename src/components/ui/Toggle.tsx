import React from "react";

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export const Toggle: React.FC<ToggleProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className = "",
}) => {
  return (
    <label
      className={`flex items-center justify-between gap-4 p-4 rounded-2xl bg-sara-warm-surface border-2 border-sara-warm-border min-h-touch cursor-pointer select-none transition-colors ${
        disabled ? "opacity-50 cursor-not-allowed" : "hover:bg-sara-warm-subtle"
      } ${className}`}
    >
      <div className="space-y-0.5">
        <span className="block text-senior-base font-bold text-sara-navy">{label}</span>
        {description && (
          <span className="block text-senior-base text-sara-warm-muted leading-tight">
            {description}
          </span>
        )}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={(e) => {
          e.preventDefault();
          if (!disabled) onChange(!checked);
        }}
        className={`relative inline-flex h-9 w-16 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sara-violet ${
          checked ? "bg-sara-navy" : "bg-stone-300"
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block h-8 w-8 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out motion-reduce:transition-none ${
            checked ? "translate-x-7" : "translate-x-0"
          }`}
        />
      </button>
    </label>
  );
};
