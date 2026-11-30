import React from "react";
import { SupportedLanguageCode } from "../../types/common";

export interface LanguageSelectProps {
  value: SupportedLanguageCode;
  onChange: (value: SupportedLanguageCode) => void;
  className?: string;
}

const LANGUAGES: { code: SupportedLanguageCode; name: string; native: string }[] = [
  { code: "en-IN", name: "English (India)", native: "English" },
  { code: "hi-IN", name: "Hindi", native: "हिंदी" },
  { code: "kn-IN", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ta-IN", name: "Tamil", native: "தமிழ்" },
  { code: "te-IN", name: "Telugu", native: "తెలుగు" },
  { code: "mr-IN", name: "Marathi", native: "मराठी" },
  { code: "bn-IN", name: "Bengali", native: "বাংলা" },
];

export const LanguageSelect: React.FC<LanguageSelectProps> = ({
  value,
  onChange,
  className = "",
}) => {
  return (
    <div className={`space-y-2 ${className}`}>
      <label htmlFor="language-select" className="block text-senior-base font-bold text-sara-navy">
        Preferred Language / पसंदीदा भाषा
      </label>
      <div className="relative">
        <select
          id="language-select"
          value={value}
          onChange={(e) => onChange(e.target.value as SupportedLanguageCode)}
          className="w-full min-h-touch px-5 py-3.5 text-senior-base font-semibold text-sara-warm-text bg-sara-warm-surface border-2 border-sara-warm-border rounded-2xl appearance-none shadow-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sara-violet pr-12 cursor-pointer"
        >
          {LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code} className="py-2">
              {lang.native} — {lang.name}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-sara-navy" aria-hidden="true">
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div>
      </div>
    </div>
  );
};
