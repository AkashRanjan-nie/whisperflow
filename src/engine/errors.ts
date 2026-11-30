export class EngineError extends Error {
  public readonly code: string;
  public readonly suggestedSafeAlternative: string;

  constructor(message: string, code: string, suggestedSafeAlternative: string) {
    super(message);
    this.name = "EngineError";
    this.code = code;
    this.suggestedSafeAlternative = suggestedSafeAlternative;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class PermissionDeniedError extends EngineError {
  public readonly permission: string;

  constructor(permission: string, actionName: string) {
    const alternative = `Keep draft locally for '${actionName}' and display a prominent permission request prompt with senior-friendly instructions.`;
    super(
      `Permission denied for '${permission}' while executing '${actionName}'.`,
      "PERMISSION_DENIED",
      alternative
    );
    this.name = "PermissionDeniedError";
    this.permission = permission;
  }
}

export class NetworkFailureError extends EngineError {
  public readonly service: string;
  public readonly retryAvailable: boolean;

  constructor(service: string, retryAvailable = true) {
    const alternative = retryAvailable
      ? `Save action state locally in browser storage and schedule a background retry when connectivity resumes.`
      : `Notify senior citizen that internet connection is unavailable and suggest calling the contact directly via phone network.`;
    super(
      `Network failure communicating with ${service}.`,
      "NETWORK_FAILURE",
      alternative
    );
    this.name = "NetworkFailureError";
    this.service = service;
    this.retryAvailable = retryAvailable;
  }
}

export class AdapterNotFoundError extends EngineError {
  public readonly actionType: string;

  constructor(actionType: string) {
    super(
      `No registered adapter found capable of handling action '${actionType}'.`,
      "ADAPTER_NOT_FOUND",
      `Switch to simulated demo mode or notify user that action '${actionType}' is currently unsupported on this device.`
    );
    this.name = "AdapterNotFoundError";
    this.actionType = actionType;
  }
}

export class UnverifiedResultError extends EngineError {
  public readonly taskId: string;

  constructor(taskId: string, reason?: string) {
    super(
      `Adapter execution result for task '${taskId}' could not be verified${reason ? `: ${reason}` : ""}.`,
      "UNVERIFIED_RESULT",
      `Mark task as failed and retain user state so senior can retry or cancel without data loss.`
    );
    this.name = "UnverifiedResultError";
    this.taskId = taskId;
  }
}
