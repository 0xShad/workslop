"use client";

import { Pause, Play } from "iconoir-react";
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { EASE_OUT } from "@/components/ui/feature-section-utils/ease";
import { cn } from "@/lib/utils";

export interface FeatureSectionItem {
  id: string;
  title: string;
  description: ReactNode;
  icon?: ReactNode;
  /** What the visual panel shows while this feature is active. */
  visual: ReactNode;
}

export interface FeatureSectionProps {
  features: FeatureSectionItem[];
  eyebrow?: ReactNode;
  heading?: ReactNode;
  description?: ReactNode;
  /** Controlled active feature id. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Advance through features on a timer. Default true. */
  autoplay?: boolean;
  /** Milliseconds per feature. Default 6000. */
  interval?: number;
  /** Visual panel side at wide sizes. Default "right". */
  visualPosition?: "left" | "right";
  /** Classes for the visual panel (set its height here). Default `h-80`. */
  visualClassName?: string;
  className?: string;
}

/**
 * Marketing features block: a vertical tab list of features beside a visual
 * panel that cross-fades and slides (in the direction of travel) to each
 * feature's visual. With `autoplay`, the active row fills a progress rail and
 * advances when it completes; hovering or focusing the block pauses it, and a
 * pause button stops it for good. Only runs while on screen.
 */
export function FeatureSection({
  features,
  eyebrow,
  heading,
  description,
  value: valueProp,
  defaultValue,
  onValueChange,
  autoplay = true,
  interval = 6000,
  visualPosition = "right",
  visualClassName,
  className,
}: FeatureSectionProps) {
  const reduce = useReducedMotion();
  const baseId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const inView = useInView(rootRef, { amount: 0.3 });
  const [internal, setInternal] = useState(
    defaultValue ?? features[0]?.id ?? "",
  );
  const controlled = valueProp !== undefined;
  const active = controlled ? valueProp : internal;
  const [dir, setDir] = useState<1 | -1>(1);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const progress = useMotionValue(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeIndex = Math.max(
    0,
    features.findIndex((f) => f.id === active),
  );

  const select = useCallback(
    (index: number) => {
      const target = features[(index + features.length) % features.length];
      if (!target) return;
      setDir(index >= activeIndex ? 1 : -1);
      progress.set(0);
      if (!controlled) setInternal(target.id);
      onValueChange?.(target.id);
    },
    [features, activeIndex, controlled, onValueChange, progress],
  );

  const running =
    autoplay &&
    !stopped &&
    !hovered &&
    !focused &&
    inView &&
    features.length > 1;

  // Keep latest select in a ref via effect (React 19 lint-safe)
  const selectRef = useRef(select);
  useEffect(() => {
    selectRef.current = select;
  }, [select]);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const next = progress.get() + (now - last) / interval;
      last = now;
      if (next >= 1) {
        selectRef.current(activeIndex + 1);
      } else {
        progress.set(next);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, interval, progress, activeIndex]);

  const onKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const map: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowRight: index + 1,
      ArrowUp: index - 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: features.length - 1,
    };
    if (!(event.key in map)) return;
    event.preventDefault();
    const next = (map[event.key] + features.length) % features.length;
    select(next);
    tabRefs.current[next]?.focus();
  };

  const current = features[activeIndex];
  const panelId = `${baseId}-panel`;
  const slide = {
    enter: (d: number) =>
      reduce ? { opacity: 0 } : { opacity: 0, y: d * 28, scale: 0.98 },
    center: { opacity: 1, y: 0, scale: 1 },
    exit: (d: number) =>
      reduce
        ? { opacity: 0 }
        : {
            opacity: 0,
            y: d * -28,
            scale: 0.98,
            transition: { duration: 0.2, ease: EASE_OUT },
          },
  };

  return (
    <div
      ref={rootRef as React.RefObject<HTMLDivElement>}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          setFocused(false);
      }}
      className={cn("@container w-full", className)}
    >
      {eyebrow || heading || description ? (
        <header className="mb-8 max-w-xl">
          {eyebrow ? (
            <p className="text-sm font-semibold uppercase tracking-[0.06em] text-primary">
              {eyebrow}
            </p>
          ) : null}
          {heading ? (
            <h2 className="mt-1.5 text-3xl font-semibold tracking-[-0.03em] text-foreground @xl:text-4xl">
              {heading}
            </h2>
          ) : null}
          {description ? (
            <p className="mt-2 text-base text-muted-foreground">{description}</p>
          ) : null}
        </header>
      ) : null}

      <div
        className={cn(
          "grid gap-6 @xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] @xl:items-center",
          visualPosition === "left" &&
            "@xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]",
        )}
      >
        <div
          className={cn(
            "flex flex-col",
            visualPosition === "left" && "@xl:order-2",
          )}
        >
          <div
            role="tablist"
            aria-orientation="vertical"
            aria-label="Features"
            className="flex flex-col gap-1.5"
          >
            {features.map((feature, i) => {
              const isActive = i === activeIndex;
              return (
                <button
                  key={feature.id}
                  ref={(node) => {
                    tabRefs.current[i] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${feature.id}`}
                  aria-selected={isActive}
                  aria-controls={panelId}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => select(i)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  className={cn(
                    "relative overflow-hidden rounded-2xl py-3.5 pr-4 pl-6 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary",
                    isActive ? "bg-muted" : "hover:bg-muted/60",
                  )}
                >
                  {/* Progress rail: a track with a fill scaled from the top. */}
                  <span
                    aria-hidden
                    className="absolute top-3.5 bottom-3.5 left-2.5 w-0.5 overflow-hidden rounded-full bg-foreground/10"
                  >
                    {isActive ? (
                      <motion.span
                        style={{ scaleY: autoplay ? progress : 1 }}
                        className="absolute inset-0 origin-top rounded-full bg-primary"
                      />
                    ) : null}
                  </span>
                  <span className="flex items-center gap-3">
                    {feature.icon ? (
                      <span
                        className={cn(
                          "grid size-8 shrink-0 place-items-center rounded-xl transition-colors [&_svg]:size-4",
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {feature.icon}
                      </span>
                    ) : null}
                    <span
                      className={cn(
                        "text-base font-semibold tracking-[-0.015em] transition-colors",
                        isActive ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {feature.title}
                    </span>
                  </span>
                  <AnimatePresence initial={false}>
                    {isActive ? (
                      <motion.span
                        key="desc"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={
                          reduce
                            ? { duration: 0 }
                            : { duration: 0.28, ease: EASE_OUT }
                        }
                        className="block overflow-hidden"
                      >
                        <span
                          className={cn(
                            "block pt-2 text-[15px] leading-relaxed text-muted-foreground",
                            feature.icon && "pl-11",
                          )}
                        >
                          {feature.description}
                        </span>
                      </motion.span>
                    ) : null}
                  </AnimatePresence>
                </button>
              );
            })}
          </div>
          {autoplay && features.length > 1 ? (
            <button
              type="button"
              onClick={() => setStopped(!stopped)}
              aria-label={stopped ? "Resume autoplay" : "Pause autoplay"}
              className="mt-3 inline-flex h-8 items-center gap-1.5 self-start rounded-full px-3 text-xs font-semibold text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary"
            >
              {stopped ? (
                <Play aria-hidden className="size-3.5" strokeWidth={2} />
              ) : (
                <Pause aria-hidden className="size-3.5" strokeWidth={2} />
              )}
              {stopped ? "Play" : "Pause"}
            </button>
          ) : null}
        </div>

        <div
          id={panelId}
          role="tabpanel"
          aria-labelledby={current ? `${baseId}-tab-${current.id}` : undefined}
          className={cn(
            "relative overflow-hidden rounded-[22px] border border-border bg-muted",
            visualClassName ?? "h-80",
            visualPosition === "left" && "@xl:order-1",
          )}
        >
          <AnimatePresence initial={false} mode="popLayout" custom={dir}>
            {current ? (
              <motion.div
                key={current.id}
                custom={dir}
                variants={slide}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.35, ease: EASE_OUT }}
                className="absolute inset-0"
              >
                {current.visual}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export default FeatureSection;
