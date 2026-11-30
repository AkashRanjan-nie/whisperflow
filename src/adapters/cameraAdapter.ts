import { EventBus, globalEventBus } from "../core/eventBus";
import { PermissionDeniedError } from "../engine/errors";
import { ActionType } from "../types/action";
import { Adapter, AdapterHealth, AdapterMode, AdapterResult } from "../types/adapter";
import { AppEventType } from "../types/event";
import { Task } from "../types/task";
import { failureInjection } from "./failureInjection";

// Senior friendly default simulated selfie SVG placeholder (data URL)
const SAMPLE_SELFIE_DATA_URL =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
      <rect width="400" height="400" fill="#f1f5f9"/>
      <circle cx="200" cy="150" r="70" fill="#cbd5e1"/>
      <path d="M100 350 C100 240, 300 240, 300 350 Z" fill="#94a3b8"/>
      <text x="200" y="380" font-family="sans-serif" font-size="14" font-weight="bold" fill="#475569" text-anchor="middle">SARA Senior Selfie (Sample Image)</text>
    </svg>`
  );

export class CameraAdapter implements Adapter {
  public readonly id = "camera_adapter";
  public readonly capabilities = ["camera", "photo"];
  private eventBus: EventBus;

  constructor(eventBus?: EventBus) {
    this.eventBus = eventBus ?? globalEventBus;
  }

  public get mode(): AdapterMode {
    if (
      typeof window !== "undefined" &&
      typeof navigator !== "undefined" &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === "function"
    ) {
      return "REAL";
    }
    return "SIMULATED";
  }

  public async execute(task: Task): Promise<AdapterResult> {
    failureInjection.checkFailure(this.id, task.actionType);

    const mode = (task.params.mode as "selfie" | "standard") || "selfie";
    const photoId = `photo_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    if (task.actionType === ActionType.CAPTURE_PHOTO) {
      // 1. If mediaDevices is available in browser, request real camera stream
      if (this.mode === "REAL") {
        try {
          const facingMode = mode === "selfie" ? "user" : "environment";
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode },
            audio: false,
          });

          // In browser runtime, capture frame from video to canvas
          let capturedDataUrl = SAMPLE_SELFIE_DATA_URL;

          if (typeof document !== "undefined") {
            const video = document.createElement("video");
            video.srcObject = stream;
            video.play();

            const canvas = document.createElement("canvas");
            canvas.width = 640;
            canvas.height = 480;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              capturedDataUrl = canvas.toDataURL("image/jpeg", 0.85);
            }

            // Stop all stream tracks to release the camera immediately
            stream.getTracks().forEach((track) => track.stop());
          }

          this.eventBus.publish(AppEventType.PHOTO_CAPTURED, {
            photoId,
            dataUrl: capturedDataUrl,
            sizeBytes: capturedDataUrl.length,
          });

          return {
            success: true,
            simulated: false, // REAL camera capture succeeded
            data: {
              photoId,
              mode,
              dataUrl: capturedDataUrl,
              source: "hardware_camera",
              simulated: false,
              timestamp: Date.now(),
            },
          };
        } catch (err: unknown) {
          const isPermissionDenied =
            err instanceof Error &&
            (err.name === "NotAllowedError" || err.name === "PermissionDeniedError");

          if (isPermissionDenied) {
            throw new PermissionDeniedError(
              "CAMERA",
              "Take Selfie / Photo"
            );
          }

          // Other camera hardware error -> fallback to sample image
          console.warn("[CameraAdapter] Hardware camera error, falling back to sample image:", err);
        }
      }

      // 2. Fallback: Sample image fallback (e.g. Node, SSR, mock test or unsupported browser)
      this.eventBus.publish(AppEventType.PHOTO_CAPTURED, {
        photoId,
        dataUrl: SAMPLE_SELFIE_DATA_URL,
        sizeBytes: SAMPLE_SELFIE_DATA_URL.length,
      });

      return {
        success: true,
        simulated: true,
        data: {
          photoId,
          mode,
          dataUrl: SAMPLE_SELFIE_DATA_URL,
          source: "sample_image_fallback",
          simulated: true,
          timestamp: Date.now(),
        },
      };
    }

    if (task.actionType === ActionType.PREVIEW_ATTACHMENT) {
      return {
        success: true,
        simulated: true,
        data: {
          status: "attachment_preview_ready",
          simulated: true,
        },
      };
    }

    return {
      success: true,
      simulated: true,
      data: { status: "acknowledged", action: task.actionType },
    };
  }

  public async healthCheck(): Promise<AdapterHealth> {
    const hasMedia = this.mode === "REAL";
    return {
      healthy: true,
      message: hasMedia
        ? "Hardware camera available (REAL mode)."
        : "Camera falling back to sample image (SIMULATED mode).",
      checkedAt: Date.now(),
    };
  }
}
