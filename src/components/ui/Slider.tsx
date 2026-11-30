import React from "react";

export interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  label: string;
  valueFormatter?: (val: number) => string;
  className?: string;
}

export const Slider: React.FC<SliderProps> = ({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  valueFormatter = (v) => `${v}`,
  className = "",
}) => {
  return (
    <div className={`space-y-3 p-4 rounded-2xl bg-sara-warm-surface border-2 border-sara-warm-border min-h-touch ${className}`}>
      <div className="flex justify-between items-center text-senior-base">
        <label htmlFor="sara-slider" className="font-bold text-sara-navy">
          {label}
        </label>
        <span className="font-extrabold text-sara-violet px-3 py-1 rounded-lg bg-sara-violet-subtle">
          {valueFormatter(value)}
        </span>
      </div>

      <div className="relative flex items-center py-2">
        <input
          id="sara-slider"
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="w-full h-4 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-sara-navy focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sara-violet"
          aria-label={label}
        />
      </div>

      <div className="flex justify-between text-xs font-semibold text-sara-warm-muted" aria-hidden="true">
        <span>{valueFormatter(min)}</span>
        <span>{valueFormatter(max)}</span>
      </div>
    </div>
  );
};
