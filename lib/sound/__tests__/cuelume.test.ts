import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_SOUND_THEME,
  DEFAULT_SOUND_VOLUME,
  readSoundEnabled,
  resolveFallbackChangeCue,
  resolveFallbackClickCue,
  SOUND_CHANGE_EVENT,
  SOUND_STORAGE_KEY,
  writeSoundEnabled,
} from "@/lib/sound/cuelume";

const cuelumeMocks = vi.hoisted(() => ({
  play: vi.fn(),
  setEnabled: vi.fn(),
  setTheme: vi.fn(),
  setVolume: vi.fn(),
}));

vi.mock("cuelume", () => cuelumeMocks);

class FakeElement {
  tagName: string;
  attrs: Record<string, string>;
  disabled: boolean;
  type?: string;
  parent: FakeElement | null;

  constructor(
    tagName: string,
    opts?: {
      attrs?: Record<string, string>;
      disabled?: boolean;
      type?: string;
      parent?: FakeElement | null;
    }
  ) {
    this.tagName = tagName.toUpperCase();
    this.attrs = opts?.attrs ?? {};
    this.disabled = opts?.disabled ?? false;
    this.type = opts?.type;
    this.parent = opts?.parent ?? null;
  }

  getAttribute(name: string): string | null {
    return name in this.attrs ? this.attrs[name] : null;
  }

  matchesSingle(selector: string): boolean {
    const trimmed = selector.trim();
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      const inner = trimmed.slice(1, -1);
      const eq = inner.indexOf("=");
      if (eq === -1) {
        return inner in this.attrs;
      }
      const key = inner.slice(0, eq);
      const val = inner.slice(eq + 1).replace(/^"|"$/g, "");
      return this.attrs[key] === val;
    }
    if (trimmed === "a[href]") {
      return this.tagName === "A" && "href" in this.attrs;
    }
    return this.tagName === trimmed.toUpperCase();
  }

  closest(selectorList: string): FakeElement | null {
    const selectors = selectorList.split(",");
    if (selectors.some((sel) => this.matchesSingle(sel))) {
      return this;
    }
    return this.parent ? this.parent.closest(selectorList) : null;
  }
}

class FakeHTMLButtonElement extends FakeElement {
  constructor(opts?: {
    attrs?: Record<string, string>;
    disabled?: boolean;
    parent?: FakeElement | null;
  }) {
    super("BUTTON", opts);
  }
}

class FakeHTMLSelectElement extends FakeElement {
  constructor(opts?: {
    attrs?: Record<string, string>;
    parent?: FakeElement | null;
  }) {
    super("SELECT", opts);
  }
}

class FakeHTMLInputElement extends FakeElement {
  constructor(opts?: {
    attrs?: Record<string, string>;
    type?: string;
    parent?: FakeElement | null;
  }) {
    super("INPUT", opts);
  }
}

describe("sound preference & cuelume fallback helpers", () => {
  const originalWindow = globalThis.window;
  const originalElement = globalThis.Element;
  const originalButton = globalThis.HTMLButtonElement;
  const originalSelect = globalThis.HTMLSelectElement;
  const originalInput = globalThis.HTMLInputElement;

  let storage: Map<string, string>;
  let dispatchedEvents: string[];

  beforeEach(() => {
    vi.clearAllMocks();
    storage = new Map<string, string>();
    dispatchedEvents = [];

    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        localStorage: {
          getItem: (key: string) => storage.get(key) ?? null,
          setItem: (key: string, val: string) => {
            storage.set(key, val);
          },
        },
        dispatchEvent: (event: Event) => {
          dispatchedEvents.push(event.type);
          return true;
        },
      },
    });

    Object.defineProperty(globalThis, "Element", {
      configurable: true,
      value: FakeElement,
    });
    Object.defineProperty(globalThis, "HTMLButtonElement", {
      configurable: true,
      value: FakeHTMLButtonElement,
    });
    Object.defineProperty(globalThis, "HTMLSelectElement", {
      configurable: true,
      value: FakeHTMLSelectElement,
    });
    Object.defineProperty(globalThis, "HTMLInputElement", {
      configurable: true,
      value: FakeHTMLInputElement,
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
    });
    Object.defineProperty(globalThis, "Element", {
      configurable: true,
      value: originalElement,
    });
    Object.defineProperty(globalThis, "HTMLButtonElement", {
      configurable: true,
      value: originalButton,
    });
    Object.defineProperty(globalThis, "HTMLSelectElement", {
      configurable: true,
      value: originalSelect,
    });
    Object.defineProperty(globalThis, "HTMLInputElement", {
      configurable: true,
      value: originalInput,
    });
  });

  it("defaults sound to enabled and respects persisted off/on values", () => {
    expect(readSoundEnabled()).toBe(true);

    storage.set(SOUND_STORAGE_KEY, "off");
    expect(readSoundEnabled()).toBe(false);

    storage.set(SOUND_STORAGE_KEY, "on");
    expect(readSoundEnabled()).toBe(true);
  });

  it("persists sound state, syncs cuelume defaults, and emits change event", () => {
    writeSoundEnabled(false);

    expect(storage.get(SOUND_STORAGE_KEY)).toBe("off");
    expect(cuelumeMocks.setTheme).toHaveBeenCalledWith(DEFAULT_SOUND_THEME);
    expect(cuelumeMocks.setVolume).toHaveBeenCalledWith(DEFAULT_SOUND_VOLUME);
    expect(cuelumeMocks.setEnabled).toHaveBeenCalledWith(false);
    expect(dispatchedEvents).toContain(SOUND_CHANGE_EVENT);
  });

  it("resolves fallback click cues for buttons, links, tabs, and skips explicit or disabled controls", () => {
    const plainBtn = new FakeHTMLButtonElement();
    expect(resolveFallbackClickCue(plainBtn as unknown as EventTarget)).toBe(
      "tap"
    );

    const disabledBtn = new FakeHTMLButtonElement({ disabled: true });
    expect(
      resolveFallbackClickCue(disabledBtn as unknown as EventTarget)
    ).toBeNull();

    const explicitBtn = new FakeHTMLButtonElement({
      attrs: { "data-cuelume-open": "" },
    });
    expect(
      resolveFallbackClickCue(explicitBtn as unknown as EventTarget)
    ).toBeNull();

    const silentBtn = new FakeHTMLButtonElement({
      attrs: { "data-cuelume-silent": "" },
    });
    expect(
      resolveFallbackClickCue(silentBtn as unknown as EventTarget)
    ).toBeNull();

    const link = new FakeElement("A", { attrs: { href: "/app/jobs" } });
    const innerSpan = new FakeElement("SPAN", { parent: link });
    expect(resolveFallbackClickCue(innerSpan as unknown as EventTarget)).toBe(
      "navigate"
    );

    const tab = new FakeHTMLButtonElement({ attrs: { role: "tab" } });
    expect(resolveFallbackClickCue(tab as unknown as EventTarget)).toBe(
      "select"
    );
  });

  it("resolves fallback change cues for selects and checkboxes while keeping text inputs silent", () => {
    const select = new FakeHTMLSelectElement();
    expect(resolveFallbackChangeCue(select as unknown as EventTarget)).toBe(
      "select"
    );

    const checkbox = new FakeHTMLInputElement({ type: "checkbox" });
    expect(resolveFallbackChangeCue(checkbox as unknown as EventTarget)).toBe(
      "toggle"
    );

    const textInput = new FakeHTMLInputElement({ type: "text" });
    expect(
      resolveFallbackChangeCue(textInput as unknown as EventTarget)
    ).toBeNull();
  });
});
