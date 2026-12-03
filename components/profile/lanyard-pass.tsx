"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { CheckCircleSolid } from "iconoir-react";

export interface LanyardPassProps {
  fullName: string;
  email: string;
  memberId: string;
  statusLabel: string;
  applicationsCount: number;
  interviewsCount: number;
}

const BARCODE_BARS = [
  2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 1, 2, 3, 1,
  1, 2, 1, 3, 2, 1, 2, 1, 1, 3, 1, 2,
];

const STAGE_WIDTH = 276;
const ANCHOR_X = STAGE_WIDTH / 2; // 138
const STRAP_REST_LEN = 112; // Reaches up past the top account bar to the viewport ceiling

export function LanyardPass({
  fullName,
  email,
  memberId,
  statusLabel,
  applicationsCount,
  interviewsCount,
}: LanyardPassProps) {
  const prefersReducedMotion = useReducedMotion();

  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);

  // Smooth spring-tracked coordinates for the strap + 3D physics
  const smoothX = useSpring(dragX, { stiffness: 260, damping: 20, mass: 0.7 });
  const smoothY = useSpring(dragY, { stiffness: 260, damping: 20, mass: 0.7 });

  // Natural pendulum angle + 3D perspective tilt
  const rawSwing = useTransform(dragX, [-180, 0, 180], [20, 0, -20]);
  const rawTiltY = useTransform(dragX, [-180, 0, 180], [-24, 0, 24]);
  const rawTiltX = useTransform(dragY, [-140, 0, 160], [18, 0, -18]);
  const rawGlareX = useTransform(dragX, [-160, 0, 160], ["15%", "50%", "85%"]);

  const swing = useSpring(rawSwing, { stiffness: 165, damping: 12, mass: 0.9 });
  const tiltY = useSpring(rawTiltY, { stiffness: 185, damping: 16 });
  const tiltX = useSpring(rawTiltX, { stiffness: 185, damping: 16 });

  // Live stretching curved strap path from top ceiling (ANCHOR_X, 0) to moving clasp
  const strapPath = useTransform([smoothX, smoothY], ([x, y]) => {
    const nx = Number(x) || 0;
    const ny = Number(y) || 0;
    const endX = ANCHOR_X + nx;
    const endY = Math.max(24, STRAP_REST_LEN + ny);
    // Slight natural curve along the strap when swung sideways
    const ctrlX = ANCHOR_X + nx * 0.35;
    const ctrlY = endY * 0.55;
    return `M ${ANCHOR_X} -24 Q ${ctrlX} ${ctrlY} ${endX} ${endY}`;
  });

  // Subtle dynamic shadow offset under the card for 3D depth
  const cardShadow = useTransform([smoothX, smoothY], ([x, y]) => {
    const nx = Number(x) || 0;
    const ny = Number(y) || 0;
    const sx = Math.round(-nx * 0.14);
    const sy = Math.round(18 + Math.max(0, ny * 0.12));
    return `${sx}px ${sy}px 34px -10px rgba(0, 0, 0, 0.22), 0 4px 12px -2px rgba(0, 0, 0, 0.08)`;
  });

  return (
    <div className="relative z-30 flex flex-col items-center select-none lg:-mt-[76px]">
      {/* 3D Perspective Stage */}
      <div
        className="relative flex flex-col items-center [perspective:1000px]"
        style={{ width: STAGE_WIDTH }}
      >
        {/* Dynamic stretching ribbed lanyard strap (extends over top bar to viewport ceiling) */}
        <svg
          aria-hidden="true"
          width={STAGE_WIDTH}
          height={STRAP_REST_LEN + 20}
          viewBox={`0 0 ${STAGE_WIDTH} ${STRAP_REST_LEN + 20}`}
          className="pointer-events-none relative z-10 overflow-visible"
        >
          <defs>
            <linearGradient
              id="lanyard-strap-grad"
              gradientUnits="userSpaceOnUse"
              x1={ANCHOR_X - 14}
              y1="0"
              x2={ANCHOR_X + 14}
              y2="0"
            >
              <stop offset="0%" stopColor="#141414" />
              <stop offset="28%" stopColor="#2e2e2e" />
              <stop offset="50%" stopColor="#1c1c1c" />
              <stop offset="78%" stopColor="#2b2b2b" />
              <stop offset="100%" stopColor="#111111" />
            </linearGradient>
          </defs>

          {/* Solid base strap (always visible even on a 0-width vertical path) */}
          <motion.path
            d={strapPath}
            fill="none"
            stroke="#1b1b1b"
            strokeWidth={28}
            strokeLinecap="butt"
          />
          {/* Shaded 3D fabric gradient overlay */}
          <motion.path
            d={strapPath}
            fill="none"
            stroke="url(#lanyard-strap-grad)"
            strokeWidth={28}
            strokeLinecap="butt"
          />
          {/* Subtle center stitch highlight for 3D fabric depth */}
          <motion.path
            d={strapPath}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth={1.5}
            strokeDasharray="3 3"
          />
        </svg>

        {/* Draggable 3D Lanyard Assembly (Clasp + Hook + Card move together) */}
        <motion.div
          drag={!prefersReducedMotion}
          dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
          dragElastic={0.55}
          dragTransition={{ bounceStiffness: 185, bounceDamping: 12 }}
          style={
            prefersReducedMotion
              ? undefined
              : {
                  x: dragX,
                  y: dragY,
                  rotate: swing,
                  rotateX: tiltX,
                  rotateY: tiltY,
                  transformOrigin: "50% 0px",
                  transformStyle: "preserve-3d",
                }
          }
          whileHover={prefersReducedMotion ? undefined : { scale: 1.015 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
          initial={
            prefersReducedMotion ? false : { rotate: -5, y: -18, opacity: 0 }
          }
          animate={{ rotate: 0, y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 145, damping: 14 }}
          title="Drag & pull to swing your Career Pass"
          className="relative z-20 -mt-5 flex cursor-grab flex-col items-center active:cursor-grabbing"
        >
          {/* Brushed metal clasp attached to strap end */}
          <div
            aria-hidden="true"
            className="relative z-20 flex h-5 w-9 items-center justify-center rounded-b-[6px] rounded-t-[2px] border border-black/20 bg-gradient-to-b from-[#b5b5b5] via-[#7a7a7a] to-[#4a4a4a] shadow-md"
          >
            <span className="h-[2px] w-5 rounded-full bg-white/35" />
          </div>

          {/* Curved metal wire hook */}
          <svg
            aria-hidden="true"
            width="26"
            height="28"
            viewBox="0 0 26 28"
            fill="none"
            className="relative z-30 -mb-3.5 -mt-0.5 drop-shadow-xs"
          >
            <path
              d="M13 1V10C13 12.2 16 12.5 16.8 14.9C17.7 17.8 15.6 22.5 12.4 22.5C9.6 22.5 8.2 20.1 9 17.6"
              stroke="#8c8c8c"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>

          {/* 3D Career Pass Card */}
          <motion.div
            style={
              prefersReducedMotion
                ? {
                    boxShadow:
                      "0 18px 34px -10px rgba(0,0,0,0.2), 0 4px 12px -2px rgba(0,0,0,0.08)",
                  }
                : { boxShadow: cardShadow }
            }
            className="relative z-10 w-[252px] overflow-hidden rounded-[20px] border border-black/10 bg-[#faf9f6] text-[#0b0c0b] dark:border-white/15"
          >
            {/* Dynamic 3D specular gloss sheen */}
            {!prefersReducedMotion ? (
              <motion.div
                aria-hidden="true"
                style={{ left: rawGlareX }}
                className="pointer-events-none absolute -top-10 h-56 w-40 -translate-x-1/2 rotate-12 bg-gradient-to-r from-transparent via-white/35 to-transparent blur-xl"
              />
            ) : null}

            {/* Subtle dot-grid paper texture */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-45"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(11,12,11,0.08) 1px, transparent 1px)",
                backgroundSize: "10px 10px",
              }}
            />

            {/* Top lanyard punch slot */}
            <div className="relative flex justify-center pt-3">
              <span
                aria-hidden="true"
                className="h-2.5 w-11 rounded-full border border-black/12 bg-[#e8e7e3] shadow-inner"
              />
            </div>

            {/* Card body */}
            <div className="relative space-y-6 px-5 pb-5 pt-5">
              {/* Brand header */}
              <div>
                <p className="text-[24px] font-bold leading-none tracking-[-0.03em] text-[#0b0c0b]">
                  workslop
                </p>
                <p className="mt-1.5 text-[8.5px] font-semibold uppercase tracking-[0.18em] text-[#8a8b8a]">
                  CAREER PASS
                </p>
              </div>

              {/* Candidate identity */}
              <div className="space-y-0.5 pt-2">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-[16px] font-bold tracking-[-0.02em] text-[#0b0c0b]">
                    {fullName}
                  </p>
                  <CheckCircleSolid
                    className="h-4 w-4 shrink-0 text-[#22c55e]"
                    aria-label="Verified profile"
                  />
                </div>
                <p className="truncate text-[11px] text-[#747574]">{email}</p>
              </div>

              {/* Metadata 2x2 grid */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-black/6 pt-4">
                <div>
                  <p className="text-[8px] font-semibold uppercase tracking-[0.12em] text-[#8a8b8a]">
                    MEMBER ID
                  </p>
                  <p className="mt-0.5 font-mono text-[12px] font-semibold text-[#0b0c0b]">
                    {memberId}
                  </p>
                </div>

                <div>
                  <p className="text-[8px] font-semibold uppercase tracking-[0.12em] text-[#8a8b8a]">
                    STATUS
                  </p>
                  <p className="mt-0.5 truncate text-[12px] font-semibold text-[#0b0c0b]">
                    {statusLabel}
                  </p>
                </div>

                <div>
                  <p className="text-[8px] font-semibold uppercase tracking-[0.12em] text-[#8a8b8a]">
                    APPLICATIONS
                  </p>
                  <p className="mt-0.5 font-mono text-[13px] font-semibold text-[#0b0c0b]">
                    {applicationsCount}
                  </p>
                </div>

                <div>
                  <p className="text-[8px] font-semibold uppercase tracking-[0.12em] text-[#8a8b8a]">
                    INTERVIEWS
                  </p>
                  <p className="mt-0.5 font-mono text-[13px] font-semibold text-[#0b0c0b]">
                    {interviewsCount}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom dark barcode strip */}
            <div className="relative flex items-center justify-between gap-3 bg-[#1a1a1a] px-4 py-3 text-white">
              <div
                aria-hidden="true"
                className="flex h-6 flex-1 items-stretch gap-[1.5px] overflow-hidden"
              >
                {BARCODE_BARS.map((width, idx) => (
                  <span
                    key={idx}
                    style={{ width: `${width}px` }}
                    className="h-full shrink-0 bg-white/90"
                  />
                ))}
              </div>
              <div className="shrink-0 text-right leading-tight">
                <p className="text-[10px] font-bold tracking-[-0.02em] text-white">
                  workslop
                </p>
                <p className="font-mono text-[7px] text-white/55">
                  {memberId}
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      <p className="mt-3 text-[11px] font-medium text-[var(--ink-muted)]">
        Your potential, all in one place.
      </p>
    </div>
  );
}
