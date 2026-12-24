import { useEffect, useState } from "react";

export const MOTION_DURATION_FAST = 140;
export const MOTION_DURATION_BASE = 220;
export const MOTION_DURATION_SLOW = 420;
export const MOTION_STAGGER_STEP = 45;
export const MOTION_EASE_OUT = "cubic-bezier(0.2, 0.75, 0.25, 1)";
export const MOTION_EASE_SNAPPY = "cubic-bezier(0.16, 1, 0.3, 1)";

export function staggerDelay(index: number, stepMs = MOTION_STAGGER_STEP, capMs = 360): string {
  const safeIndex = Math.max(0, Number.isFinite(index) ? Math.floor(index) : 0);
  const clamped = Math.min(safeIndex * Math.max(0, stepMs), capMs);
  return `${clamped}ms`;
}

export function computePointerTilt(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  maxDegrees = 5,
): { rotateX: number; rotateY: number } {
  if (rect.width <= 0 || rect.height <= 0) {
    return { rotateX: 0, rotateY: 0 };
  }
  const normX = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
  const normY = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height) * 2 - 1));
  return {
    rotateX: Number((-normY * maxDegrees).toFixed(2)),
    rotateY: Number((normX * maxDegrees).toFixed(2)),
  };
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return false;
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return reduced;
}
