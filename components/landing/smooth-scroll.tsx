"use client";

import { useEffect } from "react";
import { useReducedMotion } from "motion/react";

/**
 * Lightweight Lenis-style inertial smooth scroll for the landing page.
 * Glides slowly and smoothly on wheel & anchor clicks while staying
 * frame-rate independent, respecting prefers-reduced-motion, and never
 * fighting manual scrollbar drags or keyboard navigation.
 */
export function SmoothScroll() {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const html = document.documentElement;
    const prevScrollBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";

    let currentY = window.scrollY;
    let targetY = window.scrollY;
    let rafId: number | null = null;
    let lastTime = performance.now();
    let isAnimating = false;

    const getMaxScroll = () =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const clamp = (val: number) => Math.min(Math.max(val, 0), getMaxScroll());

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Silky slow inertial damping (~0.068 per 60fps frame)
      const ease = 1 - Math.pow(1 - 0.068, dt * 60);
      const diff = targetY - currentY;

      if (Math.abs(diff) < 0.4) {
        currentY = targetY;
        window.scrollTo(0, currentY);
        isAnimating = false;
        rafId = null;
        return;
      }

      currentY += diff * ease;
      window.scrollTo(0, currentY);
      rafId = requestAnimationFrame(step);
    };

    const startAnimation = () => {
      if (isAnimating) return;
      isAnimating = true;
      lastTime = performance.now();
      rafId = requestAnimationFrame(step);
    };

    const hasScrollableAncestor = (el: HTMLElement | null): boolean => {
      let node = el;
      while (node && node !== document.body && node !== document.documentElement) {
        const style = window.getComputedStyle(node);
        const overflowY = style.overflowY;
        if (
          (overflowY === "auto" || overflowY === "scroll") &&
          node.scrollHeight > node.clientHeight + 2
        ) {
          return true;
        }
        node = node.parentElement;
      }
      return false;
    };

    const onWheel = (event: WheelEvent) => {
      // Allow browser zoom (Ctrl/Cmd + wheel) or inner scrollable containers
      if (event.ctrlKey || event.metaKey) return;
      if (hasScrollableAncestor(event.target as HTMLElement | null)) return;

      event.preventDefault();

      // Normalize wheel delta and soften speed for a calm, heavy glide
      const deltaMultiplier =
        event.deltaMode === 1 ? 28 : event.deltaMode === 2 ? window.innerHeight : 0.78;
      if (!isAnimating) {
        currentY = window.scrollY;
        targetY = currentY;
      }
      targetY = clamp(targetY + event.deltaY * deltaMultiplier);
      startAnimation();
    };

    const onScroll = () => {
      // Sync if user drags the scrollbar or uses keyboard arrows
      if (!isAnimating) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }
    };

    const onAnchorClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement | null)?.closest(
        'a[href^="#"]'
      ) as HTMLAnchorElement | null;
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href) return;

      event.preventDefault();
      if (!isAnimating) {
        currentY = window.scrollY;
      }

      if (href === "#") {
        targetY = 0;
        startAnimation();
        return;
      }

      const targetEl = document.querySelector(href);
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        targetY = clamp(window.scrollY + rect.top - 92);
        startAnimation();
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onAnchorClick);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onAnchorClick);
      html.style.scrollBehavior = prevScrollBehavior;
    };
  }, [prefersReducedMotion]);

  return null;
}
