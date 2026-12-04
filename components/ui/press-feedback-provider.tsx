"use client";

import { useEffect, useRef } from "react";
import {
  classifyPressTier,
  computeWaveGeometry,
  INTERACTIVE_PRESS_SELECTOR,
  isPointInsideRect,
  type PressTier,
} from "@/lib/ui/press-feedback";

interface ActivePress {
  element: HTMLElement;
  tier: Exclude<PressTier, "none">;
  pointerId: number | null;
  source: "pointer" | "keyboard";
  inside: boolean;
}

const SOLID_WAVE_DURATION_MS = 400;
const SUBTLE_WAVE_DURATION_MS = 320;
const WAVE_EASING = "cubic-bezier(0.16, 1, 0.3, 1)";

function isDisabledElement(el: HTMLElement): boolean {
  if (
    el instanceof HTMLButtonElement ||
    el instanceof HTMLInputElement ||
    el instanceof HTMLSelectElement ||
    el instanceof HTMLTextAreaElement
  ) {
    if (el.disabled) return true;
  }
  return (
    el.getAttribute("aria-disabled") === "true" ||
    el.hasAttribute("disabled") ||
    el.dataset.actionStatus === "loading"
  );
}

function findInteractiveTarget(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const match = target.closest(INTERACTIVE_PRESS_SELECTOR);
  if (!(match instanceof HTMLElement)) return null;
  if (isDisabledElement(match)) return null;
  return match;
}

function resolveTier(el: HTMLElement): PressTier {
  const style = window.getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  const borderWidthPx = Math.max(
    Number.parseFloat(style.borderTopWidth) || 0,
    Number.parseFloat(style.borderRightWidth) || 0,
    Number.parseFloat(style.borderBottomWidth) || 0,
    Number.parseFloat(style.borderLeftWidth) || 0
  );

  return classifyPressTier({
    override: el.dataset.press,
    role: el.getAttribute("role"),
    isActionButton: el.hasAttribute("data-action-status"),
    backgroundColor: style.backgroundColor,
    borderColor: style.borderColor,
    borderWidthPx,
    width: rect.width,
    height: rect.height,
    hasTextContent: (el.textContent?.trim().length ?? 0) > 0,
  });
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function spawnSpecularWave(
  overlay: HTMLDivElement,
  target: HTMLElement,
  tier: Exclude<PressTier, "none">,
  originX: number,
  originY: number
) {
  if (prefersReducedMotion()) return;

  const rect = target.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  const style = window.getComputedStyle(target);
  const { localX, localY, diameter } = computeWaveGeometry(
    originX,
    originY,
    rect,
    tier
  );

  // Clipped button-shaped mask positioned over the button so badges/tooltips
  // outside the button bounds are never clipped by overflow: hidden.
  const clipBox = document.createElement("div");
  clipBox.style.position = "fixed";
  clipBox.style.left = `${rect.left}px`;
  clipBox.style.top = `${rect.top}px`;
  clipBox.style.width = `${rect.width}px`;
  clipBox.style.height = `${rect.height}px`;
  clipBox.style.borderRadius = style.borderRadius;
  clipBox.style.color = style.color;
  clipBox.style.overflow = "hidden";
  clipBox.style.pointerEvents = "none";
  clipBox.style.contain = "layout style paint";

  const duration =
    tier === "solid" ? SOLID_WAVE_DURATION_MS : SUBTLE_WAVE_DURATION_MS;

  // 1. Subtle surface commit flash (solid tier only)
  if (tier === "solid") {
    const flash = document.createElement("span");
    flash.style.position = "absolute";
    flash.style.inset = "0";
    flash.style.backgroundColor =
      "color-mix(in srgb, currentColor 8%, transparent)";
    flash.style.pointerEvents = "none";
    clipBox.appendChild(flash);

    flash.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 190,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "forwards",
    });
  }

  // 2. Crisp editorial specular wave originating at exact click coordinates
  const wave = document.createElement("span");
  wave.style.position = "absolute";
  wave.style.left = `${localX}px`;
  wave.style.top = `${localY}px`;
  wave.style.width = `${diameter}px`;
  wave.style.height = `${diameter}px`;
  wave.style.borderRadius = "9999px";
  wave.style.pointerEvents = "none";
  wave.style.willChange = "transform, opacity";

  if (tier === "solid") {
    wave.style.background =
      "radial-gradient(circle, color-mix(in srgb, currentColor 4%, transparent) 0%, color-mix(in srgb, currentColor 14%, transparent) 72%, color-mix(in srgb, currentColor 22%, transparent) 100%)";
    wave.style.boxShadow =
      "inset 0 0 0 1px color-mix(in srgb, currentColor 30%, transparent)";
  } else {
    wave.style.background =
      "radial-gradient(circle, color-mix(in srgb, currentColor 3%, transparent) 0%, color-mix(in srgb, currentColor 10%, transparent) 75%, color-mix(in srgb, currentColor 15%, transparent) 100%)";
    wave.style.boxShadow =
      "inset 0 0 0 1px color-mix(in srgb, currentColor 20%, transparent)";
  }

  clipBox.appendChild(wave);
  overlay.appendChild(clipBox);

  const animation = wave.animate(
    [
      {
        transform: "translate(-50%, -50%) scale(0.06)",
        opacity: tier === "solid" ? 0.95 : 0.85,
      },
      {
        transform: "translate(-50%, -50%) scale(0.68)",
        opacity: tier === "solid" ? 0.65 : 0.5,
        offset: 0.45,
      },
      {
        transform: "translate(-50%, -50%) scale(1)",
        opacity: 0,
      },
    ],
    {
      duration,
      easing: WAVE_EASING,
      fill: "forwards",
    }
  );

  const cleanup = () => {
    clipBox.remove();
  };

  animation.onfinish = cleanup;
  animation.oncancel = cleanup;
}

export function PressFeedbackProvider() {
  const overlayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active: ActivePress | null = null;

    const applyPressedAttr = (el: HTMLElement, tier: Exclude<PressTier, "none">) => {
      el.setAttribute("data-press-active", tier);
    };

    const clearPressedAttr = (el: HTMLElement) => {
      el.removeAttribute("data-press-active");
    };

    const cancelActive = () => {
      if (!active) return;
      clearPressedAttr(active.element);
      active = null;
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;

      const target = findInteractiveTarget(event.target);
      if (!target) return;

      const tier = resolveTier(target);
      if (tier === "none") return;

      if (active) {
        clearPressedAttr(active.element);
      }

      active = {
        element: target,
        tier,
        pointerId: event.pointerId,
        source: "pointer",
        inside: true,
      };
      applyPressedAttr(target, tier);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!active || active.source !== "pointer") return;
      if (active.pointerId !== event.pointerId) return;

      const rect = active.element.getBoundingClientRect();
      const inside = isPointInsideRect(event.clientX, event.clientY, rect);

      if (inside !== active.inside) {
        active.inside = inside;
        if (inside) {
          applyPressedAttr(active.element, active.tier);
        } else {
          clearPressedAttr(active.element);
        }
      }
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!active || active.source !== "pointer") return;
      if (active.pointerId !== event.pointerId) return;

      const { element, tier } = active;
      const rect = element.getBoundingClientRect();
      const committed =
        active.inside && isPointInsideRect(event.clientX, event.clientY, rect);

      clearPressedAttr(element);
      active = null;

      if (committed && overlayRef.current && !isDisabledElement(element)) {
        spawnSpecularWave(
          overlayRef.current,
          element,
          tier,
          event.clientX,
          event.clientY
        );
      }
    };

    const handlePointerCancel = (event: PointerEvent) => {
      if (!active || active.source !== "pointer") return;
      if (active.pointerId !== event.pointerId) return;
      cancelActive();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key !== "Enter" && event.key !== " ") return;

      const target = findInteractiveTarget(event.target);
      if (!target) return;

      const tier = resolveTier(target);
      if (tier === "none") return;

      if (active) {
        clearPressedAttr(active.element);
      }

      active = {
        element: target,
        tier,
        pointerId: null,
        source: "keyboard",
        inside: true,
      };
      applyPressedAttr(target, tier);

      // Enter activates immediately on keydown on native buttons/links
      if (event.key === "Enter" && overlayRef.current) {
        const rect = target.getBoundingClientRect();
        spawnSpecularWave(
          overlayRef.current,
          target,
          tier,
          rect.left + rect.width / 2,
          rect.top + rect.height / 2
        );
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (!active || active.source !== "keyboard") return;
      if (event.key !== "Enter" && event.key !== " ") return;

      const { element, tier } = active;
      clearPressedAttr(element);
      active = null;

      // Space commits on keyup for native buttons
      if (event.key === " " && overlayRef.current && !isDisabledElement(element)) {
        const rect = element.getBoundingClientRect();
        spawnSpecularWave(
          overlayRef.current,
          element,
          tier,
          rect.left + rect.width / 2,
          rect.top + rect.height / 2
        );
      }
    };

    window.addEventListener("pointerdown", handlePointerDown, {
      capture: true,
      passive: true,
    });
    window.addEventListener("pointermove", handlePointerMove, {
      capture: true,
      passive: true,
    });
    window.addEventListener("pointerup", handlePointerUp, {
      capture: true,
      passive: true,
    });
    window.addEventListener("pointercancel", handlePointerCancel, {
      capture: true,
      passive: true,
    });
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    window.addEventListener("keyup", handleKeyUp, { capture: true });
    window.addEventListener("blur", cancelActive);

    return () => {
      cancelActive();
      window.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("pointermove", handlePointerMove, true);
      window.removeEventListener("pointerup", handlePointerUp, true);
      window.removeEventListener("pointercancel", handlePointerCancel, true);
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("keyup", handleKeyUp, true);
      window.removeEventListener("blur", cancelActive);
    };
  }, []);

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      data-press-overlay=""
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
    />
  );
}
