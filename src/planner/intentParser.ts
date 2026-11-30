import {
  ConversationContext,
  IntentParseResult,
  ParsedActionDetails,
  ParsedIntent,
  SupportedLanguage,
  CallActionDetails,
  WhatsAppActionDetails,
  PhotoActionDetails,
  EmailActionDetails,
} from "./types";

/**
 * Detect language based on script ranges and characteristic lexical tokens.
 */
export function detectLanguage(text: string, override?: SupportedLanguage): SupportedLanguage {
  if (override && override !== "auto") {
    return override;
  }

  // Check Unicode ranges
  if (/[\u0C80-\u0CFF]/.test(text)) {
    return "kn"; // Kannada script
  }
  if (/[\u0900-\u097F]/.test(text)) {
    return "hi"; // Devanagari script (Hindi)
  }

  const lower = text.toLowerCase();

  // Romanized Kannada markers
  if (
    /\b(madi|maadi|nantara|manege|avarige|avarannu|tegedu|tegedukolli|aamele|anta|kare|hege)\b/.test(
      lower
    )
  ) {
    return "kn";
  }

  // Hinglish markers
  if (
    /\b(ko|karo|kardo|baad|usko|unko|bhejo|bhej|ghar|pahunch|phir|fir|lagao|karna|hai|tha)\b/.test(
      lower
    )
  ) {
    return "hinglish";
  }

  return "en";
}

function normalizeText(text: string): string {
  return text.replace(/[.,!?;|।]+$/, "").trim();
}

/**
 * Extract Call action details.
 */
function extractCallAction(
  clause: string,
  lang: SupportedLanguage
): { action?: CallActionDetails; contact?: string; missingContact?: boolean } {
  const text = clause.trim();

  // Guard against condition clauses being mistaken for call commands
  if (/^\s*(after|once|jab|mugida|nantara|katne\s+ke\s+baad|call\s+(?:ends|katne|mugida))\b/i.test(text)) {
    return {};
  }

  const isCallKeyword =
    /\b(call|phone|dial|ring)\b/i.test(text) ||
    /[\u0900-\u097F]/.test(text) && /(फोन|कॉल|डायल)/.test(text) ||
    /[\u0C80-\u0CFF]/.test(text) && /(ಕರೆ|ಕಾಲ್)/.test(text) ||
    /\b(kare|call madi)\b/i.test(text);

  if (!isCallKeyword) {
    return {};
  }

  let contact = "";

  // English: "Call Ravi Sharma", "Please call Dr. Verma"
  const enMatch = text.match(
    /(?:^|\b)(?:call|phone|ring|dial)\s+(?:to\s+)?([A-Z][a-zA-Z0-9_.\s]*?)(?=\s+(?:after|then|and|on|\.|$)|$)/i
  );
  if (enMatch && enMatch[1]) {
    const candidate = normalizeText(enMatch[1]);
    if (!/^(karo|kardo|lagao|madi|maadi|ends|over|done|him|her|them|later)$/i.test(candidate)) {
      contact = candidate;
    }
  }

  // Hindi Devanagari: "रवि शर्मा को फोन करो", "रवि शर्मा को कॉल करो"
  if (!contact) {
    const hiMatch = text.match(/(?:^|\s)([\u0900-\u097F\s]+?)\s*को\s*(?:फोन|कॉल|डायल)/);
    if (hiMatch && hiMatch[1]) {
      contact = normalizeText(hiMatch[1]);
    }
  }

  // Hinglish: "Ravi Sharma ko call karo", "Doctor ko call lagao"
  if (!contact) {
    const hinglishMatch = text.match(/(?:^|\b)(.+?)\s+ko\s+(?:call|phone|dial)/i);
    if (hinglishMatch && hinglishMatch[1]) {
      contact = normalizeText(hinglishMatch[1]);
    }
  }

  // Kannada Script: "ರವಿ ಶರ್ಮಗೆ ಕರೆ ಮಾಡಿ"
  if (!contact) {
    const knScriptMatch = text.match(/([\u0C80-\u0CFF\s]+?)(?:ಗೆ|ಅವರಿಗೆ)?\s*(?:ಕರೆ\s*ಮಾಡಿ|ಕಾಲ್\s*ಮಾಡಿ)/);
    if (knScriptMatch && knScriptMatch[1]) {
      contact = normalizeText(knScriptMatch[1]);
    }
  }

  // Kannada Romanized: "Ravi Sharmage call madi"
  if (!contact) {
    const knRomMatch = text.match(/(?:^|\b)(.+?)(?:ge|\s+ge)\s+(?:call|kare)/i);
    if (knRomMatch && knRomMatch[1]) {
      contact = normalizeText(knRomMatch[1]);
    }
  }

  // Fallback (e.g. lowercase name or title)
  if (!contact) {
    const fallbackMatch = text.match(/\bcall\s+([a-zA-Z0-9\s.]+)/i);
    if (fallbackMatch && fallbackMatch[1]) {
      const candidate = normalizeText(fallbackMatch[1]);
      if (!/^(karo|kardo|lagao|madi|maadi|ends|over|done|him|her|them|later)$/i.test(candidate)) {
        contact = candidate;
      }
    }
  }

  if (contact) {
    contact = contact.replace(/\b(please|kripya|dayavittu)\b/gi, "").trim();
  }

  if (!contact || contact.toLowerCase() === "him" || contact.toLowerCase() === "her") {
    if (
      /^(?:please\s+)?call$/i.test(text.trim()) ||
      /^(?:कॉल करो|फोन करो)$/.test(text.trim()) ||
      /^(?:call madi|ಕರೆ ಮಾಡಿ)$/i.test(text.trim())
    ) {
      return { missingContact: true };
    }
    return {};
  }

  return {
    contact,
    action: {
      type: "CALL",
      contactName: contact,
      rawText: clause,
    },
  };
}

/**
 * Extract WhatsApp action details.
 */
function extractWhatsAppAction(
  clause: string,
  knownContact: string | undefined,
  context: ConversationContext | undefined
): { action?: WhatsAppActionDetails; missingRecipient?: boolean; missingMessage?: boolean } {
  const text = clause.trim();

  const isWhatsApp = /whatsapp|व्हाट्सएप|ವಾಟ್ಸಾಪ್/i.test(text);
  if (!isWhatsApp) {
    return {};
  }

  const waitForCallEnded =
    /after\s+(?:the\s+)?call\s+ends|call\s+katne\s+ke\s+baad|call\s+khatam|फोन\s+कटने\s+के\s+बाद|ಕರೆ\s+ಮುಗಿದ\s+ನಂತರ|call\s+mugida\s+nantara/i.test(
      text
    );

  let recipient = "";
  let message = "";

  // 1. Check pronoun references first: "WhatsApp him", "WhatsApp her", "usko", "avarige"
  if (
    /\b(him|her|them)\b/i.test(text) ||
    /उसे|उसको|उनको/.test(text) ||
    /\b(usko|unko|avarige)\b/i.test(text) ||
    /ಅವರಿಗೆ/.test(text)
  ) {
    recipient = knownContact || context?.lastContact || "";
  }

  // 2. English recipient
  if (!recipient) {
    const enRecip = text.match(/(?:whatsapp|message)\s+([A-Z][a-zA-Z\s.]+?)(?=\s+(?:that|saying|message|ki|\.|$)|$)/i);
    if (enRecip && enRecip[1]) {
      recipient = normalizeText(enRecip[1]);
    }
  }

  // 3. Hindi: "<recipient> को व्हाट्सएप करो कि <message>"
  if (!recipient) {
    const hiRecip = text.match(/([\u0900-\u097F\s.]+?)\s*को\s*व्हाट्सएप\s*(?:करो|कीजिए)?/);
    if (hiRecip && hiRecip[1]) {
      recipient = normalizeText(hiRecip[1]);
    }
  }

  // 4. Hinglish: "<recipient> ko WhatsApp karo ki <message>"
  if (!recipient) {
    const hingRecip = text.match(/([a-zA-Z\s.]+?)\s+ko\s+whatsapp\s*(?:karo|kardo|bhejo)?/i);
    if (hingRecip && hingRecip[1]) {
      recipient = normalizeText(hingRecip[1]);
    }
  }

  // 5. Kannada: "<recipient>ge WhatsApp madi anta <message>"
  if (!recipient) {
    const knRecip = text.match(/([a-zA-Z\u0C80-\u0CFF\s.]+?)(?:ಗೆ|ge)\s*(?:ವಾಟ್ಸಾಪ್|whatsapp)/i);
    if (knRecip && knRecip[1]) {
      recipient = normalizeText(knRecip[1]);
    }
  }

  // Message extraction
  // English: "that I reached home", "saying ..."
  const msgEn = text.match(/(?:that|saying|message)\s+(.+?)(?=\s*(?:then|and|\.|$)|$)/i);
  if (msgEn && msgEn[1]) {
    message = normalizeText(msgEn[1]);
  }

  // Hindi: "कि मैं घर पहुंच गया"
  if (!message) {
    const msgHi = text.match(/कि\s+([\u0900-\u097F\s]+?)(?=\s*(?:फिर|और|\.|$)|$)/);
    if (msgHi && msgHi[1]) {
      message = normalizeText(msgHi[1]);
    }
  }

  // Hinglish: "ki main ghar pahunch gaya"
  if (!message) {
    const msgHing = text.match(/\bki\s+([a-zA-Z\s]+?)(?=\s*(?:fir|phir|then|and|\.|$)|$)/i);
    if (msgHing && msgHing[1]) {
      message = normalizeText(msgHing[1]);
    }
  }

  // Kannada Script: "ನಾನು ಮನೆಗೆ ತಲುಪಿದೆ ಎಂದು"
  if (!message) {
    const msgKnScript = text.match(/([\u0C80-\u0CFF\s]+?)\s*ಎಂದು\s*(?:ಅವರಿಗೆ)?\s*ವಾಟ್ಸಾಪ್/);
    if (msgKnScript && msgKnScript[1]) {
      message = normalizeText(msgKnScript[1]);
    }
  }

  // Kannada Romanized: "nanu manege talupide anta"
  if (!message) {
    const msgKnRom = text.match(/([a-zA-Z\s]+?)\s+anta\s+(?:avarige\s+)?whatsapp/i);
    if (msgKnRom && msgKnRom[1]) {
      message = normalizeText(msgKnRom[1]);
    }
  }

  const finalRecipient = recipient || knownContact || context?.lastContact;

  if (!finalRecipient) {
    return { missingRecipient: true };
  }

  if (!message) {
    return { missingMessage: true };
  }

  return {
    action: {
      type: "WHATSAPP",
      recipientName: finalRecipient,
      message,
      waitForCallEnded,
      rawText: clause,
    },
  };
}

/**
 * Extract Photo / Selfie action details.
 */
function extractPhotoAction(clause: string): PhotoActionDetails | null {
  const text = clause.trim();

  const isPhoto =
    /\b(selfie|photo|picture|camera|snap)\b/i.test(text) ||
    /सेल्फी|फोटो|तस्वीर/.test(text) ||
    /ಸೆಲ್ಫಿ|ಫೋಟೋ/.test(text);

  if (!isPhoto) {
    return null;
  }

  const isSelfie = /selfie|सेल्फी|ಸೆಲ್ಫಿ/i.test(text);

  return {
    type: "PHOTO",
    mode: isSelfie ? "selfie" : "standard",
    previewRequired: true,
    rawText: clause,
  };
}

/**
 * Extract Email action details.
 */
function extractEmailAction(
  clause: string,
  hasPrecedingPhoto: boolean
): { action?: EmailActionDetails; missingRecipient?: boolean } {
  const text = clause.trim();
  const isEmail =
    /\b(email|mail)\b/i.test(text) ||
    /ईमेल|मेल/.test(text) ||
    /ಇಮೇಲ್|ಮೇಲ್/.test(text);

  if (!isEmail) {
    return {};
  }

  let recipient = "";

  // English: "email it to Surbhi", "email Surbhi"
  const enRecip = text.match(/(?:email|mail)\s+(?:it\s+)?to\s+([A-Z][a-zA-Z\s.]+)/i);
  if (enRecip && enRecip[1]) {
    recipient = normalizeText(enRecip[1]);
  }

  // Hindi: "सुरभि को ईमेल करो", "सुरभि को ईमेल भेज दो"
  if (!recipient) {
    const hiRecip = text.match(/(?:^|\s)([\u0900-\u097F]+?)\s*को\s*ईमेल/);
    if (hiRecip && hiRecip[1]) {
      recipient = normalizeText(hiRecip[1]);
    }
  }

  // Hinglish: "Surbhi ko email kardo", "Surbhi ko email bhej do"
  if (!recipient) {
    const hingRecip = text.match(/(?:^|\s)([a-zA-Z.]+?)\s+ko\s+email/i);
    if (hingRecip && hingRecip[1]) {
      recipient = normalizeText(hingRecip[1]);
    }
  }

  // Kannada: "ಸುರಭಿಗೆ ಇಮೇಲ್ ಮಾಡಿ" / "Surbhige email madi"
  if (!recipient) {
    const knScript = text.match(/(?:^|\s)([\u0C80-\u0CFF]+?)(?:ಗೆ)?\s*ಇಮೇಲ್/);
    if (knScript && knScript[1]) {
      recipient = normalizeText(knScript[1]);
    }
  }
  if (!recipient) {
    const knRom = text.match(/(?:^|\s)([a-zA-Z.]+?)(?:ge|\s+ge)\s+email/i);
    if (knRom && knRom[1]) {
      recipient = normalizeText(knRom[1]);
    }
  }

  // Fallback recipient
  if (!recipient) {
    const fallMatch = text.match(
      /(?:email|mail)\s+(?:it\s+)?(?:to\s+)?([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|[a-zA-Z]+)/i
    );
    if (fallMatch && fallMatch[1] && !/^(it|photo|selfie|that)$/i.test(fallMatch[1])) {
      recipient = normalizeText(fallMatch[1]);
    }
  }

  if (!recipient) {
    return { missingRecipient: true };
  }

  const attachPhoto =
    hasPrecedingPhoto ||
    /\b(it|photo|selfie|attachment|picture)\b/i.test(text) ||
    /फोटो|सेल्फी/.test(text) ||
    /ಸೆಲ್ಫಿ|ಫೋಟೋ/.test(text);

  return {
    action: {
      type: "EMAIL",
      recipientName: recipient,
      subject: attachPhoto ? "Photo from SARA" : "Message from SARA",
      attachPhoto,
      rawText: clause,
    },
  };
}

/**
 * Generate a courteous, senior-friendly clarification question.
 */
function buildClarificationQuestion(
  missingItem: string,
  lang: SupportedLanguage,
  recipientContext?: string
): string {
  switch (missingItem) {
    case "CALL_CONTACT":
      if (lang === "hi" || lang === "hinglish") {
        return "आप किसे कॉल करना चाहते हैं? कृपया नाम बताइए।";
      }
      if (lang === "kn") {
        return "ನೀವು ಯಾರಿಗೆ ಕರೆ ಮಾಡಲು ಬಯಸುತ್ತೀರಿ? ದಯವಿಟ್ಟು ಹೆಸರು ತಿಳಿಸಿ.";
      }
      return "Who would you like me to call? Please say the name.";

    case "WHATSAPP_RECIPIENT":
      if (lang === "hi" || lang === "hinglish") {
        return "व्हाट्सएप संदेश किसे भेजना है?";
      }
      if (lang === "kn") {
        return "ವಾಟ್ಸಾಪ್ ಸಂದೇಶವನ್ನು ಯಾರಿಗೆ ಕಳುಹಿಸಬೇಕು?";
      }
      return "Who would you like to send a WhatsApp message to?";

    case "WHATSAPP_MESSAGE":
      const rec = recipientContext ? ` ${recipientContext}` : "";
      if (lang === "hi" || lang === "hinglish") {
        return `${rec ? recipientContext + " को " : ""}व्हाट्सएप पर क्या संदेश भेजना है?`;
      }
      if (lang === "kn") {
        return "ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಯಾವ ಸಂದೇಶವನ್ನು ಕಳುಹಿಸಬೇಕು?";
      }
      return `What message would you like to WhatsApp${rec ? " to " + recipientContext : ""}?`;

    case "EMAIL_RECIPIENT":
      if (lang === "hi" || lang === "hinglish") {
        return "ईमेल किसे भेजना है?";
      }
      if (lang === "kn") {
        return "ಇಮೇಲ್ ಯಾರಿಗೆ ಕಳುಹಿಸಬೇಕು?";
      }
      return "Who should I email this to?";

    default:
      if (lang === "hi" || lang === "hinglish") {
        return "मुझे पूरी तरह समझ नहीं आया। क्या आप कॉल करना चाहते हैं, व्हाट्सएप भेजना चाहते हैं, या फोटो लेना चाहते हैं?";
      }
      if (lang === "kn") {
        return "ನನಗೆ ಸರಿಯಾಗಿ ಅರ್ಥವಾಗಲಿಲ್ಲ. ನೀವು ಕರೆ ಮಾಡಲು, ವಾಟ್ಸಾಪ್ ಮಾಡಲು ಅಥವಾ ಫೋಟೋ ತೆಗೆಯಲು ಬಯಸುತ್ತೀರಾ?";
      }
      return "I could not quite understand that action. Would you like to call someone, send a WhatsApp message, or take a photo?";
  }
}

/**
 * Split transcript into smart clauses, dividing sentences, sequencing markers,
 * and multi-action conjunctions (e.g. "take a selfie and email it to Surbhi").
 */
function splitIntoActionClauses(transcript: string): string[] {
  const normalized = transcript
    .replace(/[।]/g, ". ")
    .replace(/\b(?:and\s+then|then|after\s+that|fir|phir|aamele|nantara)\b/gi, ". ")
    .replace(/\b(?:and|aur|मತ್ತು)\s+(?=(?:[A-Z][a-z]+|[\u0900-\u097F]+|[\u0C80-\u0CFF]+)?\s*(?:ko|ge)?\s*(?:email|mail|ಇಮೇಲ್|ईमेल))/gi, ". ")
    .replace(/(?:ತೆಗೆದುಕೊಂಡು|tegedu)\s+(?=(?:[A-Z][a-z]+|[\u0900-\u097F]+|[\u0C80-\u0CFF]+)?\s*(?:ಗೆ|ge)?\s*(?:ಇಮೇಲ್|email))/gi, ". ");

  return normalized
    .split(/[.!?;]+\s*/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Main Deterministic Rule-Based Intent Parser (Layer 2).
 */
export function parseIntent(
  transcript: string,
  preferredLanguage?: SupportedLanguage,
  context?: ConversationContext
): IntentParseResult {
  const trimmed = transcript.trim();
  if (!trimmed) {
    return {
      status: "needs_clarification",
      needsClarification: true,
      clarificationQuestion: "How can I help you? You can ask me to make a call, send a WhatsApp, or take a photo.",
      missingEntities: ["transcript"],
    };
  }

  const detectedLanguage = detectLanguage(trimmed, preferredLanguage);

  const clauses = splitIntoActionClauses(trimmed);

  const actions: ParsedActionDetails[] = [];
  const contacts: string[] = [];
  const messages: string[] = [];
  const recipients: string[] = [];
  let photos = false;

  let currentCallContact: string | undefined = undefined;

  for (const clause of clauses) {
    // 1. Try Call
    const callRes = extractCallAction(clause, detectedLanguage);
    if (callRes.missingContact) {
      return {
        status: "needs_clarification",
        needsClarification: true,
        clarificationQuestion: buildClarificationQuestion("CALL_CONTACT", detectedLanguage),
        missingEntities: ["contactName"],
      };
    }
    if (callRes.action) {
      actions.push(callRes.action);
      contacts.push(callRes.action.contactName);
      currentCallContact = callRes.action.contactName;
    }

    // 2. Try WhatsApp
    const waRes = extractWhatsAppAction(clause, currentCallContact, context);
    if (waRes.missingRecipient) {
      return {
        status: "needs_clarification",
        needsClarification: true,
        clarificationQuestion: buildClarificationQuestion("WHATSAPP_RECIPIENT", detectedLanguage),
        missingEntities: ["recipientName"],
      };
    }
    if (waRes.missingMessage) {
      return {
        status: "needs_clarification",
        needsClarification: true,
        clarificationQuestion: buildClarificationQuestion("WHATSAPP_MESSAGE", detectedLanguage, currentCallContact),
        missingEntities: ["message"],
      };
    }
    if (waRes.action) {
      actions.push(waRes.action);
      recipients.push(waRes.action.recipientName);
      messages.push(waRes.action.message);
    }

    // 3. Try Photo
    const photoAction = extractPhotoAction(clause);
    if (photoAction) {
      actions.push(photoAction);
      photos = true;
    }

    // 4. Try Email
    const emailRes = extractEmailAction(clause, photos);
    if (emailRes.missingRecipient) {
      return {
        status: "needs_clarification",
        needsClarification: true,
        clarificationQuestion: buildClarificationQuestion("EMAIL_RECIPIENT", detectedLanguage),
        missingEntities: ["recipientEmail"],
      };
    }
    if (emailRes.action) {
      actions.push(emailRes.action);
      recipients.push(emailRes.action.recipientName);
    }
  }

  // If no actions parsed
  if (actions.length === 0) {
    return {
      status: "low_confidence",
      needsClarification: true,
      confidence: 0.2,
      clarificationQuestion: buildClarificationQuestion("UNKNOWN", detectedLanguage),
      rawTranscript: trimmed,
    };
  }

  // Calculate confidence score
  let confidence = 0.95;
  if (actions.length === 1 && !contacts.length && !messages.length) {
    confidence = 0.75;
  }

  const intent: ParsedIntent = {
    id: `intent_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    rawTranscript: trimmed,
    detectedLanguage,
    confidence,
    userGoalSummary: actions
      .map((a) => {
        switch (a.type) {
          case "CALL":
            return `Call ${a.contactName}`;
          case "WHATSAPP":
            return `WhatsApp ${a.recipientName} ("${a.message}")`;
          case "PHOTO":
            return `Take ${a.mode}`;
          case "EMAIL":
            return `Email to ${a.recipientName}`;
        }
      })
      .join(" -> "),
    actions,
    entities: {
      contacts,
      messages,
      recipients,
      photos,
    },
  };

  return {
    status: "success",
    intent,
    needsClarification: false,
  };
}
