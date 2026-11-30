export interface Contact {
  id: string;
  name: string;
  relationship: string;
  phoneNumber: string;
  email?: string;
  avatarUrl?: string;
  isQuickDial?: boolean;
}

export type SupportedLanguageCode =
  | "en-IN"
  | "hi-IN"
  | "kn-IN"
  | "ta-IN"
  | "te-IN"
  | "bn-IN"
  | "mr-IN";

export interface Language {
  code: SupportedLanguageCode;
  displayName: string;
  nativeName: string;
  isDefault?: boolean;
}

export interface UserSettings {
  language: SupportedLanguageCode;
  voiceSpeed: number; // e.g. 0.8 to 1.2
  voicePitch: number;
  highContrast: boolean;
  largeText: boolean;
  hapticFeedback: boolean;
  requireApprovalForActions: boolean;
}
