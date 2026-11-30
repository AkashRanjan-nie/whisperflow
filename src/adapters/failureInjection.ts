import { NetworkFailureError, PermissionDeniedError } from "../engine/errors";

export interface FailureConfig {
  networkFailure: boolean;
  permissionDenied: boolean;
  targetAdapter?: string;
  targetAction?: string;
  remainingFailures?: number; // for transient failure testing
}

export class FailureInjectionController {
  private config: FailureConfig = {
    networkFailure: false,
    permissionDenied: false,
  };

  public enableNetworkFailure(targetAdapter?: string, targetAction?: string, maxFailures?: number): void {
    this.config.networkFailure = true;
    this.config.targetAdapter = targetAdapter;
    this.config.targetAction = targetAction;
    this.config.remainingFailures = maxFailures;
  }

  public disableNetworkFailure(): void {
    this.config.networkFailure = false;
    this.config.targetAdapter = undefined;
    this.config.targetAction = undefined;
    this.config.remainingFailures = undefined;
  }

  public enablePermissionDenied(targetAdapter?: string, targetAction?: string): void {
    this.config.permissionDenied = true;
    this.config.targetAdapter = targetAdapter;
    this.config.targetAction = targetAction;
  }

  public disablePermissionDenied(): void {
    this.config.permissionDenied = false;
  }

  public reset(): void {
    this.config = {
      networkFailure: false,
      permissionDenied: false,
    };
  }

  public isNetworkFailureActive(): boolean {
    return this.config.networkFailure;
  }

  public isPermissionDeniedActive(): boolean {
    return this.config.permissionDenied;
  }

  /**
   * Check if the current call should fail.
   * Throws typed NetworkFailureError or PermissionDeniedError if active.
   */
  public checkFailure(adapterId: string, actionType: string): void {
    const matchesAdapter =
      !this.config.targetAdapter || this.config.targetAdapter === adapterId;
    const matchesAction =
      !this.config.targetAction || this.config.targetAction === actionType;

    if (!matchesAdapter || !matchesAction) {
      return;
    }

    if (this.config.networkFailure) {
      if (this.config.remainingFailures !== undefined) {
        if (this.config.remainingFailures > 0) {
          this.config.remainingFailures--;
          throw new NetworkFailureError(`${adapterId} (Injected Failure)`, true);
        } else {
          // Exhausted failure count, self-disable
          this.disableNetworkFailure();
          return;
        }
      }
      throw new NetworkFailureError(`${adapterId} (Injected Failure)`, true);
    }

    if (this.config.permissionDenied) {
      throw new PermissionDeniedError(
        adapterId.toUpperCase().replace("_ADAPTER", ""),
        actionType
      );
    }
  }
}

export const failureInjection = new FailureInjectionController();
