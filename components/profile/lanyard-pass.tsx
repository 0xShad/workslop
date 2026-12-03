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

  // Pendulum swing & 3D tilt derived from drag displacement
  const rawSwing = useTransform(dragX, [-160, 0, 160], [16, 0, -16]);
  const rawTiltY = useTransform(dragX, [-160, 0, 160], [-18, 0, 18]);
  const rawTiltX = useTransform(dragY, [-120, 0, 120], [14, 0, -14]);

  const swing = useSpring(rawSwing, { stiffness: 170, damping: 14, mass: 0.9 });
  const tiltY = useSpring(rawTiltY, { stiffness: 190, damping: 18 });
  const tiltX = useSpring(rawTiltX, { stiffness: 190, damping: 18 });

  return (
    <div className="flex flex-col items-center select-none">
      {/* Perspective stage */}
      <div className="relative flex flex-col items-center pt-0 [perspective:900px]">
        {/* Dark ribbed lanyard strap anchored to top */}
        <div
          aria-hidden="true"
          className="h-12 w-7 bg-[#222222] shadow-inner"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 3px)",
          }}
        />

        {/* Brushed metal clasp */}
        <div
          aria-hidden="true"
          className="relative z-10 -mt-0.5 flex h-5 w-8 items-center justify-center rounded-b-[5px] rounded-t-[2px] border border-black/15 bg-gradient-to-b from-[#a3a3a3] via-[#737373] to-[#525252] shadow-sm"
        />

        {/* Curved metal wire hook */}
        <svg
          aria-hidden="true"
          width="24"
          height="26"
          viewBox="0 0 24 26"
          fill="none"
          className="relative z-20 -mb-3.5 -mt-0.5"
        >
          <path
            d="M12 1V9C12 11.2 14.8 11.5 15.6 13.8C16.5 16.5 14.5 21 11.5 21C8.8 21 7.6 18.8 8.3 16.4"
            stroke="#8a8a8a"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>

        {/* Interactive swinging ID card */}
        <motion.div
          drag={!prefersReducedMotion}
          dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
          dragElastic={0.42}
          dragTransition={{ bounceStiffness: 220, bounceDamping: 14 }}
          style={
            prefersReducedMotion
              ? undefined
              : {
                  x: dragX,
                  y: dragY,
                  rotate: swing,
                  rotateX: tiltX,
                  rotateY: tiltY,
                  transformOrigin: "50% 8px",
                }
          }
          whileHover={prefersReducedMotion ? undefined : { rotate: -1.2 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
          title="Drag to swing your Career Pass"
          className="relative z-10 w-[252px] cursor-grab overflow-hidden rounded-[20px] border border-black/8 bg-[#faf9f6] text-[#0b0c0b] active:cursor-grabbing dark:border-white/12"
          // Realistic layered card shadow
          initial={prefersReducedMotion ? false : { rotate: -4, y: -14, opacity: 0 }}
          animate={{ rotate: 0, y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 150, damping: 15 }}
        >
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
              className="h-2.5 w-11 rounded-full border border-black/10 bg-[#e8e7e3] shadow-inner"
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
              <p className="font-mono text-[7px] text-white/55">{memberId}</p>
            </div>
          </div>
        </motion.div>
      </div>

      <p className="mt-3 text-[11px] font-medium text-[var(--ink-muted)]">
        Your potential, all in one place.
      </p>
    </div>
  );
}
