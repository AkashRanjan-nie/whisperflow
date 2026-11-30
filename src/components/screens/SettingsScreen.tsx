"use client";

import React from "react";
import { SupportedLanguageCode, UserSettings } from "../../types/common";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Toggle } from "../ui/Toggle";
import { Slider } from "../ui/Slider";
import { LanguageSelect } from "../ui/LanguageSelect";

export interface IntegrationStatus {
  name: string;
  type: string;
  mode: "REAL" | "SIMULATED" | "UNAVAILABLE";
  description: string;
}

export interface SettingsScreenProps {
  settings: UserSettings;
  onUpdateSettings: (newSettings: Partial<UserSettings>) => void;
  integrations: IntegrationStatus[];
  onClearDemoData: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onUpdateSettings,
  integrations,
  onClearDemoData,
}) => {
  return (
    <div className="flex flex-col space-y-6 max-w-2xl mx-auto w-full px-4 pb-12">
      <div className="pt-2">
        <h1 className="text-3xl font-bold tracking-tight text-brand-navy">
          Settings & Preferences
        </h1>
        <p className="text-sm text-slate-500">
          Customize how SARA talks, displays text, and protects your privacy.
        </p>
      </div>

      {/* Voice & Language Preferences */}
      <Card className="space-y-5">
        <h2 className="text-lg font-bold text-brand-navy border-b border-slate-100 pb-2">
          Voice & Language
        </h2>

        <div className="space-y-2">
          <label className="text-base font-semibold text-brand-navy block">
            Preferred Language
          </label>
          <LanguageSelect
            value={settings.language}
            onChange={(lang: SupportedLanguageCode) => onUpdateSettings({ language: lang })}
          />
        </div>

        <div className="pt-2">
          <Slider
            label="Speech Speed (Speaking Pace)"
            value={settings.voiceSpeed ?? 0.9}
            min={0.7}
            max={1.3}
            step={0.1}
            valueFormatter={(val) => `${val.toFixed(1)}x`}
            onChange={(val) => onUpdateSettings({ voiceSpeed: val })}
          />
          <p className="text-xs text-slate-500 mt-1">
            0.8x to 0.9x is recommended for calmer, more distinct speech for seniors.
          </p>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <Toggle
            label="Senior Confirmation For Actions"
            checked={settings.requireApprovalForActions ?? true}
            onChange={(checked) => onUpdateSettings({ requireApprovalForActions: checked })}
            description="When enabled, SARA always asks for your confirmation before sending any external message."
          />
        </div>
      </Card>

      {/* Senior Accessibility & Display */}
      <Card className="space-y-4">
        <h2 className="text-lg font-bold text-brand-navy border-b border-slate-100 pb-2">
          Senior Accessibility
        </h2>

        <Toggle
          label="Extra Large Text (24px Base)"
          checked={settings.largeText}
          onChange={(checked) =>
            onUpdateSettings({ largeText: checked })
          }
          description="Enlarges headings, buttons, and task labels across the entire app for easier reading."
        />

        <Toggle
          label="High Contrast Mode"
          checked={settings.highContrast}
          onChange={(checked) =>
            onUpdateSettings({ highContrast: checked })
          }
          description="Increases contrast on borders and background surfaces."
        />
      </Card>

      {/* Hardware Integrations & Safe Modes */}
      <Card className="space-y-4">
        <h2 className="text-lg font-bold text-brand-navy border-b border-slate-100 pb-2">
          Hardware & App Integrations
        </h2>
        <p className="text-sm text-slate-600">
          SARA runs in a secure sandbox. Sensitive phone and messaging actions operate in verified simulated modes to avoid unintentional charges or calls.
        </p>

        <div className="space-y-3 pt-1">
          {integrations.map((item, idx) => {
            const badgeColor =
              item.mode === "REAL"
                ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                : item.mode === "SIMULATED"
                ? "bg-sky-100 text-sky-800 border-sky-300"
                : "bg-slate-100 text-slate-700 border-slate-300";

            return (
              <div
                key={idx}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/50"
              >
                <div>
                  <p className="font-bold text-sm text-brand-navy">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.description}</p>
                </div>
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full border ${badgeColor}`}
                >
                  {item.mode}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Privacy Guarantee */}
      <Card className="space-y-3 bg-brand-violet-bg/30 border-brand-violet-light">
        <div className="flex items-center gap-2">
          <span className="text-xl">🛡️</span>
          <h2 className="text-base font-bold text-brand-navy">
            SARA Senior Privacy Guarantee
          </h2>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">
          Your voice is processed on your device through the browser speech engine. SARA never records or stores raw audio recordings to any server. Your contacts and workflows remain securely on this phone.
        </p>
      </Card>

      {/* Reset / Demo Data */}
      <Card className="space-y-3 border-red-200 bg-red-50/30">
        <h2 className="text-base font-bold text-red-900">Reset Demo Data</h2>
        <p className="text-xs text-red-700">
          Clears local storage, saved workflows, and custom contact overrides back to default hackathon demo settings.
        </p>
        <div>
          <Button variant="danger" onClick={onClearDemoData}>
            Clear Demo Data & Reset
          </Button>
        </div>
      </Card>
    </div>
  );
};
