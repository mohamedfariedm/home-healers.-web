import { MAX_IMAGE_BYTES, MAX_IMAGE_SIDE } from "./config";

const ALLOWED_IMAGE = ["image/jpeg", "image/png", "image/webp"];
/** Photos are shrunk to this side before upload: fast on mobile data, well under the 4096 px limit. */
const TARGET_SIDE = 2048;

export type PreparedImage = { blob: Blob; fileName: string; width: number; height: number };

export class ImageError extends Error {
  reason: "unsupported" | "too_large" | "decode_failed";
  constructor(reason: ImageError["reason"]) {
    super(reason);
    this.reason = reason;
  }
}

async function decode(file: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; close?: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      // fall through to <img>
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode"));
      el.src = url;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Validates, resizes and converts a picked photo to JPEG/PNG/WebP within the API limits.
 * HEIC/HEIF is converted to JPEG when the browser can decode it, otherwise rejected.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  const type = (file.type || "").toLowerCase();
  const isHeic = type === "image/heic" || type === "image/heif" || /\.(heic|heif)$/i.test(file.name);
  if (!isHeic && !ALLOWED_IMAGE.includes(type)) throw new ImageError("unsupported");

  let decoded;
  try {
    decoded = await decode(file);
  } catch {
    throw new ImageError("decode_failed");
  }

  const { width, height } = decoded;
  const longest = Math.max(width, height);
  const needsResize = longest > TARGET_SIDE || file.size > 3 * 1024 * 1024 || isHeic;

  if (!needsResize) {
    decoded.close?.();
    if (file.size > MAX_IMAGE_BYTES || longest > MAX_IMAGE_SIDE) throw new ImageError("too_large");
    return { blob: file, fileName: file.name || "photo", width, height };
  }

  const scale = Math.min(1, TARGET_SIDE / longest);
  const outW = Math.max(1, Math.round(width * scale));
  const outH = Math.max(1, Math.round(height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ImageError("decode_failed");
  ctx.drawImage(decoded.source, 0, 0, outW, outH);
  decoded.close?.();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new ImageError("decode_failed");
  if (blob.size > MAX_IMAGE_BYTES) throw new ImageError("too_large");
  return { blob, fileName: "photo.jpg", width: outW, height: outH };
}

/** Voice formats the API accepts. Visitors may also send webm; signed-in clients may not. */
export function pickVoiceMime(isGuest: boolean): { mime: string; ext: string } | null {
  if (typeof window === "undefined" || !window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) return null;
  const candidates: { mime: string; ext: string }[] = [
    { mime: "audio/mp4", ext: "m4a" },
    { mime: "audio/ogg;codecs=opus", ext: "ogg" },
    ...(isGuest
      ? [
          { mime: "audio/webm;codecs=opus", ext: "webm" },
          { mime: "audio/webm", ext: "webm" },
        ]
      : []),
  ];
  return candidates.find((c) => window.MediaRecorder.isTypeSupported(c.mime)) ?? null;
}
