export type PerformanceMode = "full" | "balanced" | "light";
export type FrameMotionPreference = "all" | "original" | "off";
export const FRAME_MOTION_KEY = "eternal-frame-motion";
export function parseFrameMotion(value: unknown): FrameMotionPreference {
  return value === "original" || value === "off" ? value : "all";
}

export function frameMotionHint({
  mode,
  reducedMotion,
  frameMotion,
}: {
  mode: PerformanceMode;
  reducedMotion: boolean;
  frameMotion: FrameMotionPreference;
}) {
  if (reducedMotion) return "A redução de movimento do aparelho está ativa.";
  if (mode === "light")
    return "O modo Leve pausa as molduras. Use Equilibrado ou Completo para ver os efeitos.";
  if (frameMotion === "off") return "Você pausou as molduras neste aparelho.";
  if (frameMotion === "original") return "As molduras com arte estática ficam paradas.";
  return "Artes estáticas também ganham reflexos e partículas ao redor da foto.";
}

export type PerformancePreference = "auto" | PerformanceMode;
export type DeviceSignals = { mobile: boolean; saveData: boolean; memory?: number; cores?: number; reducedMotion: boolean };
export const PERFORMANCE_KEY = "eternal-performance-preference";

export function parsePerformancePreference(value: unknown): PerformancePreference {
  return value === "full" || value === "balanced" || value === "light" ? value : "auto";
}

export function resolvePerformance(preference: PerformancePreference, device: DeviceSignals): PerformanceMode {
  if (preference !== "auto") return preference;
  if (device.saveData) return "light";
  if (!device.mobile) return "full";
  if ((device.memory !== undefined && device.memory <= 4) || (device.cores !== undefined && device.cores <= 4)) return "light";
  return "balanced";
}

export function eventParticleCount(intensity: number, mode: PerformanceMode, reducedMotion: boolean) {
  if (reducedMotion || !Number.isFinite(intensity)) return 0;
  const cap = mode === "full" ? 24 : mode === "balanced" ? 8 : 3;
  return Math.max(0, Math.min(cap, Math.floor(intensity * 8)));
}
