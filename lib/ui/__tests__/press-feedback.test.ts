import { describe, expect, it } from "vitest";
import {
  classifyPressTier,
  computeWaveGeometry,
  isPointInsideRect,
  parseCssAlpha,
  type PressTierDescriptor,
} from "../press-feedback";

function makeDescriptor(
  overrides: Partial<PressTierDescriptor> = {}
): PressTierDescriptor {
  return {
    override: undefined,
    role: null,
    isActionButton: false,
    backgroundColor: "rgba(0, 0, 0, 0)",
    borderColor: "rgba(0, 0, 0, 0)",
    borderWidthPx: 0,
    width: 120,
    height: 40,
    hasTextContent: true,
    ...overrides,
  };
}

describe("parseCssAlpha", () => {
  it("returns 0 for transparent and empty inputs", () => {
    expect(parseCssAlpha("")).toBe(0);
    expect(parseCssAlpha(null)).toBe(0);
    expect(parseCssAlpha("transparent")).toBe(0);
    expect(parseCssAlpha("rgba(0, 0, 0, 0)")).toBe(0);
  });

  it("parses rgba comma syntax and modern slash syntax", () => {
    expect(parseCssAlpha("rgba(11, 12, 11, 0.5)")).toBe(0.5);
    expect(parseCssAlpha("rgb(11 12 11 / 0.25)")).toBe(0.25);
    expect(parseCssAlpha("oklch(0.5 0.1 240 / 40%)")).toBe(0.4);
  });

  it("returns 1 for opaque rgb/hex colors", () => {
    expect(parseCssAlpha("rgb(11, 12, 11)")).toBe(1);
    expect(parseCssAlpha("#0b0c0b")).toBe(1);
  });
});

describe("classifyPressTier", () => {
  it("honors explicit data-press overrides", () => {
    expect(
      classifyPressTier(
        makeDescriptor({
          override: "none",
          isActionButton: true,
          backgroundColor: "rgb(11, 12, 11)",
        })
      )
    ).toBe("none");

    expect(
      classifyPressTier(
        makeDescriptor({
          override: "subtle",
          backgroundColor: "rgb(11, 12, 11)",
        })
      )
    ).toBe("subtle");

    expect(
      classifyPressTier(
        makeDescriptor({
          override: "solid",
          role: "tab",
        })
      )
    ).toBe("solid");
  });

  it("classifies ActionButtons and solid/cream/bordered buttons as Tier 1 (solid)", () => {
    expect(classifyPressTier(makeDescriptor({ isActionButton: true }))).toBe(
      "solid"
    );
    expect(
      classifyPressTier(makeDescriptor({ backgroundColor: "rgb(11, 12, 11)" }))
    ).toBe("solid");
    expect(
      classifyPressTier(
        makeDescriptor({ backgroundColor: "rgb(242, 241, 238)" })
      )
    ).toBe("solid");
    expect(
      classifyPressTier(
        makeDescriptor({
          borderColor: "rgba(0, 0, 0, 0.12)",
          borderWidthPx: 1,
        })
      )
    ).toBe("solid");
  });

  it("classifies tabs, ghost text buttons, and compact icon-only buttons as Tier 2 (subtle)", () => {
    expect(
      classifyPressTier(
        makeDescriptor({
          role: "tab",
          backgroundColor: "rgb(242, 241, 238)",
        })
      )
    ).toBe("subtle");

    expect(classifyPressTier(makeDescriptor())).toBe("subtle");

    expect(
      classifyPressTier(
        makeDescriptor({
          width: 36,
          height: 36,
          hasTextContent: false,
          backgroundColor: "rgba(0, 0, 0, 0.06)",
        })
      )
    ).toBe("subtle");
  });

  it("still classifies opaque circular icon CTAs as Tier 1 (solid)", () => {
    expect(
      classifyPressTier(
        makeDescriptor({
          width: 36,
          height: 36,
          hasTextContent: false,
          backgroundColor: "rgb(11, 12, 11)",
        })
      )
    ).toBe("solid");
  });
});

describe("isPointInsideRect", () => {
  const rect = { left: 100, top: 50, right: 220, bottom: 90, width: 120, height: 40 };

  it("returns true inside bounds and within the 10px hysteresis margin", () => {
    expect(isPointInsideRect(150, 70, rect)).toBe(true);
    expect(isPointInsideRect(90, 50, rect)).toBe(true);
    expect(isPointInsideRect(230, 100, rect)).toBe(true);
  });

  it("returns false once dragged past hysteresis", () => {
    expect(isPointInsideRect(89, 70, rect)).toBe(false);
    expect(isPointInsideRect(150, 101, rect)).toBe(false);
  });
});

describe("computeWaveGeometry", () => {
  const rect = { left: 100, top: 200, width: 160, height: 40 };

  it("clamps origin coordinates inside the element bounds", () => {
    const geom = computeWaveGeometry(80, 260, rect, "solid");
    expect(geom.localX).toBe(0);
    expect(geom.localY).toBe(40);
  });

  it("computes a larger sweep radius for corner clicks than center clicks", () => {
    const center = computeWaveGeometry(180, 220, rect, "solid");
    const corner = computeWaveGeometry(100, 200, rect, "solid");
    expect(corner.maxRadius).toBeGreaterThan(center.maxRadius);
    expect(corner.diameter).toBe(Math.ceil(corner.maxRadius * 2));
  });

  it("keeps subtle tier waves tighter than solid tier waves", () => {
    const solid = computeWaveGeometry(180, 220, rect, "solid");
    const subtle = computeWaveGeometry(180, 220, rect, "subtle");
    expect(subtle.maxRadius).toBeLessThan(solid.maxRadius);
  });
});
