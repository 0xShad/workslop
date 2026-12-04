export type PressTier = "solid" | "subtle" | "none";

export const INTERACTIVE_PRESS_SELECTOR =
  'button, a[class*="rounded"], [role="button"], [role="tab"], summary, [data-press]';

export const PRESS_HYSTERESIS_PX = 10;

export interface PressTierDescriptor {
  override: string | null | undefined;
  role: string | null | undefined;
  isActionButton: boolean;
  backgroundColor: string;
  borderColor: string;
  borderWidthPx: number;
  width: number;
  height: number;
  hasTextContent: boolean;
}

export interface RectLike {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface WaveGeometry {
  localX: number;
  localY: number;
  maxRadius: number;
  diameter: number;
}

/**
 * Extracts the alpha channel (0..1) from a computed CSS color string
 * (rgb/rgba/color/transparent). Returns 0 for transparent/empty values.
 */
export function parseCssAlpha(color: string | null | undefined): number {
  if (!color) return 0;
  const trimmed = color.trim().toLowerCase();
  if (!trimmed || trimmed === "transparent" || trimmed === "none") return 0;

  // rgba(r, g, b, a)
  const commaRgba = trimmed.match(
    /^rgba\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*([\d.]+)\s*\)$/
  );
  if (commaRgba) {
    return clamp(Number.parseFloat(commaRgba[1]), 0, 1);
  }

  // rgb(r g b / a) or oklch(... / a) or color(... / a)
  const slashAlpha = trimmed.match(/\/\s*([\d.]+%?)\s*\)$/);
  if (slashAlpha) {
    const raw = slashAlpha[1];
    if (raw.endsWith("%")) {
      return clamp(Number.parseFloat(raw) / 100, 0, 1);
    }
    return clamp(Number.parseFloat(raw), 0, 1);
  }

  // Opaque rgb(...) / hex / named / oklch(...) without alpha slash
  return 1;
}

export function isPressTierOverride(value: string | null | undefined): value is PressTier {
  return value === "solid" || value === "subtle" || value === "none";
}

/**
 * Auto-classifies an interactive element into Tier 1 ("solid") or Tier 2 ("subtle"),
 * honoring explicit `data-press` overrides first.
 */
export function classifyPressTier(descriptor: PressTierDescriptor): PressTier {
  if (isPressTierOverride(descriptor.override)) {
    return descriptor.override;
  }

  if (descriptor.isActionButton) {
    return "solid";
  }

  if (descriptor.role === "tab") {
    return "subtle";
  }

  const bgAlpha = parseCssAlpha(descriptor.backgroundColor);
  const borderAlpha =
    descriptor.borderWidthPx > 0 ? parseCssAlpha(descriptor.borderColor) : 0;

  const isCompactIconOnly =
    !descriptor.hasTextContent &&
    descriptor.width > 0 &&
    descriptor.height > 0 &&
    descriptor.width <= 40 &&
    descriptor.height <= 40;

  // Solidly filled buttons (including solid circular icon CTAs) get Tier 1
  if (bgAlpha >= 0.85) {
    return "solid";
  }

  // Compact icon-only buttons with transparent/tinted backgrounds stay Tier 2
  if (isCompactIconOnly) {
    return "subtle";
  }

  // Visibly filled or bordered pills/buttons get Tier 1
  if (bgAlpha > 0.04 || borderAlpha > 0.08) {
    return "solid";
  }

  return "subtle";
}

/**
 * Checks whether a pointer coordinate lies within a target rect expanded by
 * a hysteresis margin (default 10px per Apple fluid gesture guidelines).
 */
export function isPointInsideRect(
  x: number,
  y: number,
  rect: RectLike,
  paddingPx: number = PRESS_HYSTERESIS_PX
): boolean {
  return (
    x >= rect.left - paddingPx &&
    x <= rect.right + paddingPx &&
    y >= rect.top - paddingPx &&
    y <= rect.bottom + paddingPx
  );
}

/**
 * Computes pointer-origin wave coordinates and radius needed for the leading
 * specular ring to sweep cleanly past the farthest corner of the button.
 */
export function computeWaveGeometry(
  originX: number,
  originY: number,
  rect: Pick<RectLike, "left" | "top" | "width" | "height">,
  tier: Exclude<PressTier, "none"> = "solid"
): WaveGeometry {
  const width = Math.max(0, rect.width);
  const height = Math.max(0, rect.height);
  const localX = clamp(originX - rect.left, 0, width);
  const localY = clamp(originY - rect.top, 0, height);

  const farX = Math.max(localX, width - localX);
  const farY = Math.max(localY, height - localY);
  const cornerDistance = Math.hypot(farX, farY);

  // Solid tier sweeps cleanly past every corner; subtle tier stays tighter
  const overshoot = tier === "solid" ? 1.12 : 0.96;
  const maxRadius = Math.max(18, cornerDistance * overshoot);
  const diameter = Math.ceil(maxRadius * 2);

  return {
    localX,
    localY,
    maxRadius,
    diameter,
  };
}

function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}
