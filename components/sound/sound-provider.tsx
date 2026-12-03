"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { bind, type PlayOptions, type SoundName } from "cuelume";
import {
  playCue,
  readSoundEnabled,
  resolveFallbackChangeCue,
  resolveFallbackClickCue,
  SOUND_CHANGE_EVENT,
  SOUND_STORAGE_KEY,
  syncSoundEngine,
  writeSoundEnabled,
} from "@/lib/sound/cuelume";

interface SoundContextValue {
  enabled: boolean;
  mounted: boolean;
  setSoundEnabled: (next: boolean) => void;
  toggleSound: () => void;
  play: (name: SoundName, options?: PlayOptions) => void;
}

const SoundContext = createContext<SoundContextValue | null>(null);

function emptySubscribe() {
  return () => {};
}

function getSoundSnapshot(): boolean {
  return readSoundEnabled();
}

function getServerSoundSnapshot(): boolean {
  return true;
}

function subscribeSound(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== SOUND_STORAGE_KEY) return;
    syncSoundEngine(readSoundEnabled());
    onStoreChange();
  };

  window.addEventListener(SOUND_CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(SOUND_CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}

export function SoundProvider({ children }: { children: ReactNode }) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const enabled = useSyncExternalStore(
    subscribeSound,
    getSoundSnapshot,
    getServerSoundSnapshot
  );

  useEffect(() => {
    syncSoundEngine(enabled);
  }, [enabled]);

  useEffect(() => {
    syncSoundEngine(readSoundEnabled());
    const unbind = bind();

    const handleClick = (event: MouseEvent) => {
      const cue = resolveFallbackClickCue(event.target);
      if (cue) {
        playCue(cue);
      }
    };

    const handleChange = (event: Event) => {
      const cue = resolveFallbackChangeCue(event.target);
      if (cue) {
        playCue(cue);
      }
    };

    document.addEventListener("click", handleClick);
    document.addEventListener("change", handleChange);

    return () => {
      unbind();
      document.removeEventListener("click", handleClick);
      document.removeEventListener("change", handleChange);
    };
  }, []);

  const setSoundEnabled = useCallback((next: boolean) => {
    writeSoundEnabled(next);
    if (next) {
      playCue("toggle");
    }
  }, []);

  const toggleSound = useCallback(() => {
    const next = !readSoundEnabled();
    setSoundEnabled(next);
  }, [setSoundEnabled]);

  const play = useCallback((name: SoundName, options?: PlayOptions) => {
    playCue(name, options);
  }, []);

  return (
    <SoundContext.Provider
      value={{ enabled, mounted, setSoundEnabled, toggleSound, play }}
    >
      {children}
    </SoundContext.Provider>
  );
}

export function useSound(): SoundContextValue {
  const context = useContext(SoundContext);
  if (!context) {
    return {
      enabled: true,
      mounted: false,
      setSoundEnabled: writeSoundEnabled,
      toggleSound: () => writeSoundEnabled(!readSoundEnabled()),
      play: playCue,
    };
  }
  return context;
}
