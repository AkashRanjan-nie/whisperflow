import { TaskStatus } from "./task";

export enum AppEventType {
  CALL_STARTED = "CALL_STARTED",
  CALL_ENDED = "CALL_ENDED",
  APPROVAL_REQUESTED = "APPROVAL_REQUESTED",
  APPROVAL_GRANTED = "APPROVAL_GRANTED",
  APPROVAL_DENIED = "APPROVAL_DENIED",
  CONTACT_SELECTED = "CONTACT_SELECTED",
  PHOTO_CAPTURED = "PHOTO_CAPTURED",
  MESSAGE_PREPARED = "MESSAGE_PREPARED",
  MESSAGE_SENT = "MESSAGE_SENT",
  EMAIL_PREPARED = "EMAIL_PREPARED",
  EMAIL_SENT = "EMAIL_SENT",
  TASK_STATUS_CHANGED = "TASK_STATUS_CHANGED",
  WORKFLOW_UPDATED = "WORKFLOW_UPDATED",
  SPEECH_RECOGNIZED = "SPEECH_RECOGNIZED",
  SPEECH_SYNTHESIS_REQUESTED = "SPEECH_SYNTHESIS_REQUESTED",
  ERROR_OCCURRED = "ERROR_OCCURRED",
}

export interface CallEndedPayload {
  contactId: string;
  durationSeconds: number;
  callOutcome: "completed" | "missed" | "cancelled" | "rejected";
}

export interface ApprovalPayload {
  taskId: string;
  actionType: string;
  summary: string;
  timestamp: number;
}

export interface ContactSelectedPayload {
  contactId: string;
  contactName: string;
  phoneNumber: string;
}

export interface PhotoCapturedPayload {
  photoId: string;
  blobUrl?: string;
  dataUrl?: string;
  sizeBytes: number;
}

export interface TaskStatusChangedPayload {
  taskId: string;
  previousStatus: TaskStatus;
  newStatus: TaskStatus;
  workflowId?: string;
}

export interface WorkflowUpdatedPayload {
  workflowId: string;
  status: string;
  activeTaskId?: string;
}

export interface ErrorOccurredPayload {
  code: string;
  message: string;
  context?: Record<string, unknown>;
}

export interface AppEventPayloadMap {
  [AppEventType.CALL_STARTED]: { contactId: string };
  [AppEventType.CALL_ENDED]: CallEndedPayload;
  [AppEventType.APPROVAL_REQUESTED]: ApprovalPayload;
  [AppEventType.APPROVAL_GRANTED]: ApprovalPayload;
  [AppEventType.APPROVAL_DENIED]: ApprovalPayload;
  [AppEventType.CONTACT_SELECTED]: ContactSelectedPayload;
  [AppEventType.PHOTO_CAPTURED]: PhotoCapturedPayload;
  [AppEventType.MESSAGE_PREPARED]: { recipient: string; messagePreview: string };
  [AppEventType.MESSAGE_SENT]: { recipient: string; messageId: string };
  [AppEventType.EMAIL_PREPARED]: { recipient: string; subject: string };
  [AppEventType.EMAIL_SENT]: { recipient: string; emailId: string };
  [AppEventType.TASK_STATUS_CHANGED]: TaskStatusChangedPayload;
  [AppEventType.WORKFLOW_UPDATED]: WorkflowUpdatedPayload;
  [AppEventType.SPEECH_RECOGNIZED]: { transcript: string; confidence: number };
  [AppEventType.SPEECH_SYNTHESIS_REQUESTED]: { text: string; language: string };
  [AppEventType.ERROR_OCCURRED]: ErrorOccurredPayload;
}

export interface AppEvent<TType extends AppEventType = AppEventType> {
  id: string;
  type: TType;
  payload: AppEventPayloadMap[TType];
  timestamp: number;
}
