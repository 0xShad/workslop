import {
  play,
  setEnabled,
  setTheme,
  setVolume,
  type PlayOptions,
  type SoundName,
  type ThemeName,
} from "cuelume";

export const SOUND_STORAGE_KEY = "workslop-sound";
export const SOUND_VOLUME_STORAGE_KEY = "workslop-sound-volume";
export const SOUND_CHANGE_EVENT = "workslop-sound-change";
export const DEFAULT_SOUND_VOLUME = 0.45;
export const DEFAULT_SOUND_VOLUME_PERCENT = 45;
export const DEFAULT_SOUND_THEME: ThemeName = "default";

const EXPLICIT_CUELUME_SELECTOR = [
  "[data-cuelume-tap]",
  "[data-cuelume-type]",
  "[data-cuelume-select]",
  "[data-cuelume-toggle]",
  "[data-cuelume-open]",
  "[data-cuelume-close]",
  "[data-cuelume-navigate]",
  "[data-cuelume-silent]",
].join(",");

/**
 * Reads the persisted sound preference from localStorage.
 * Defaults to `true` (enabled) on SSR or when no preference is stored.
 */
export function readSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (raw === "off" || raw === "false") return false;
    return true;
  } catch {
    return true;
  }
}

export function readSoundVolumePercent(): number {
  if (typeof window === "undefined") return DEFAULT_SOUND_VOLUME_PERCENT;
  try {
    const raw = window.localStorage.getItem(SOUND_VOLUME_STORAGE_KEY);
    if (raw === null) return DEFAULT_SOUND_VOLUME_PERCENT;
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) return DEFAULT_SOUND_VOLUME_PERCENT;
    return Math.min(100, Math.max(0, parsed));
  } catch {
    return DEFAULT_SOUND_VOLUME_PERCENT;
  }
}

/**
 * Configures Cuelume global engine defaults (theme, volume, enabled state).
 */
export function syncSoundEngine(
  enabled: boolean,
  volumePercent: number = readSoundVolumePercent()
): void {
  if (typeof window === "undefined") return;
  try {
    const clamped = Math.min(100, Math.max(0, Math.round(volumePercent)));
    setTheme(DEFAULT_SOUND_THEME);
    setVolume(clamped / 100);
    setEnabled(enabled && clamped > 0);
  } catch {
    // Ignore Web Audio initialization issues in restricted environments
  }
}

/**
 * Persists the sound preference, updates Cuelume, and notifies subscribers.
 */
export function writeSoundEnabled(enabled: boolean): void {
  const currentVolume = readSoundVolumePercent();
  const effectiveVolume = enabled && currentVolume === 0 ? DEFAULT_SOUND_VOLUME_PERCENT : currentVolume;
  if (enabled && currentVolume === 0 && typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        SOUND_VOLUME_STORAGE_KEY,
        String(effectiveVolume)
      );
    } catch {
      // Ignore storage errors
    }
  }
  syncSoundEngine(enabled, effectiveVolume);
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    // Ignore storage errors in private browsing
  }
  window.dispatchEvent(new Event(SOUND_CHANGE_EVENT));
}

/**
 * Persists the sound volume percentage (0..100), updates Cuelume, and notifies subscribers.
 */
export function writeSoundVolumePercent(volumePercent: number): void {
  const clamped = Math.min(100, Math.max(0, Math.round(volumePercent)));
  const nextEnabled = clamped > 0;
  syncSoundEngine(nextEnabled, clamped);
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_VOLUME_STORAGE_KEY, String(clamped));
    window.localStorage.setItem(SOUND_STORAGE_KEY, nextEnabled ? "on" : "off");
  } catch {
    // Ignore storage errors in private browsing
  }
  window.dispatchEvent(new Event(SOUND_CHANGE_EVENT));
}

/**
 * Imperatively plays a Cuelume sound cue. Safe to call in SSR or restricted browsers.
 */
export function playCue(name: SoundName, options?: PlayOptions): void {
  if (typeof window === "undefined") return;
  try {
    play(name, options);
  } catch {
    // Never break UI interactions if Web Audio is unavailable
  }
}

/**
 * Resolves a fallback cue for native interactive elements that do not carry an
 * explicit `data-cuelume-*` attribute (and are not opted out via `data-cuelume-silent`).
 */
export function resolveFallbackClickCue(
  target: EventTarget | null
): SoundName | null {
  if (typeof Element === "undefined" || !(target instanceof Element)) {
    return null;
  }

  // If the clicked node or an ancestor already defines an explicit cuelume cue
  // or opts out with data-cuelume-silent, let cuelume's own bind() handle it.
  if (target.closest(EXPLICIT_CUELUME_SELECTOR)) {
    return null;
  }

  const interactive = target.closest(
    'button, [role="button"], [role="tab"], a[href], summary'
  );
  if (!interactive) return null;

  // Respect disabled controls
  if (
    (interactive instanceof HTMLButtonElement && interactive.disabled) ||
    interactive.getAttribute("aria-disabled") === "true"
  ) {
    return null;
  }

  // Tabs play crisp detent select
  if (interactive.getAttribute("role") === "tab") {
    return "select";
  }

  // Navigation links play navigate whoosh
  if (interactive.tagName === "A") {
    return "navigate";
  }

  // All other buttons / role="button" / summary play tap
  return "tap";
}

/**
 * Resolves a fallback cue for native form control changes (checkboxes, radios, selects).
 * Text inputs and textareas remain intentionally silent.
 */
export function resolveFallbackChangeCue(
  target: EventTarget | null
): SoundName | null {
  if (typeof Element === "undefined" || !(target instanceof Element)) {
    return null;
  }

  if (target.closest(EXPLICIT_CUELUME_SELECTOR)) {
    return null;
  }

  if (target instanceof HTMLSelectElement) {
    return "select";
  }

  if (target instanceof HTMLInputElement) {
    if (target.type === "checkbox" || target.type === "radio") {
      return "toggle";
    }
  }

  return null;
}
