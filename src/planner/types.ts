import { ActionType } from "../types/action";
import { Plan } from "../types/plan";

export type SupportedLanguage = "en" | "hi" | "hinglish" | "kn" | "auto";

export interface CallActionDetails {
  type: "CALL";
  contactName: string;
  phoneNumber?: string;
  rawText: string;
}

export interface WhatsAppActionDetails {
  type: "WHATSAPP";
  recipientName: string;
  message: string;
  waitForCallEnded?: boolean;
  rawText: string;
}

export interface PhotoActionDetails {
  type: "PHOTO";
  mode: "selfie" | "standard";
  previewRequired: boolean;
  rawText: string;
}

export interface EmailActionDetails {
  type: "EMAIL";
  recipientName: string;
  recipientEmail?: string;
  subject?: string;
  body?: string;
  attachPhoto?: boolean;
  rawText: string;
}

export type ParsedActionDetails =
  | CallActionDetails
  | WhatsAppActionDetails
  | PhotoActionDetails
  | EmailActionDetails;

export interface ExtractedEntities {
  contacts: string[];
  messages: string[];
  recipients: string[];
  photos: boolean;
}

export interface ParsedIntent {
  id: string;
  rawTranscript: string;
  detectedLanguage: SupportedLanguage;
  confidence: number;
  userGoalSummary: string;
  actions: ParsedActionDetails[];
  entities: ExtractedEntities;
}

export interface ConversationContext {
  lastContact?: string;
  activeWorkflowId?: string;
  preferredLanguage?: SupportedLanguage;
  previousIntents?: ParsedIntent[];
}

export type IntentParseResult =
  | {
      status: "success";
      intent: ParsedIntent;
      needsClarification: false;
    }
  | {
      status: "needs_clarification";
      needsClarification: true;
      clarificationQuestion: string;
      missingEntities: string[];
      partialIntent?: ParsedIntent;
    }
  | {
      status: "low_confidence";
      needsClarification: true;
      confidence: number;
      clarificationQuestion: string;
      rawTranscript: string;
    };

export interface PlanValidationError {
  code:
    | "UNKNOWN_ACTION_TYPE"
    | "MISSING_DEPENDENCY"
    | "DEPENDENCY_CYCLE"
    | "MISSING_UPSTREAM_APPROVAL"
    | "INVALID_SCHEMA";
  message: string;
  taskId?: string;
}

export interface PlanValidationResult {
  valid: boolean;
  errors: PlanValidationError[];
  plan?: Plan;
}
