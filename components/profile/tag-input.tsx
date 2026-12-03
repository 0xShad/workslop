"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Plus, Xmark } from "iconoir-react";

interface TagInputProps {
  id: string;
  label: string;
  hint?: string;
  placeholder: string;
  values: string[];
  onChange: (next: string[]) => void;
  maxItems: number;
  suggestions?: readonly string[];
  error?: string;
}

export function TagInput({
  id,
  label,
  hint,
  placeholder,
  values,
  onChange,
  maxItems,
  suggestions,
  error,
}: TagInputProps) {
  const [draft, setDraft] = useState("");
  const prefersReducedMotion = useReducedMotion();

  function addTag(raw: string) {
    const cleaned = raw.trim();
    if (!cleaned) return;
    if (values.length >= maxItems) return;
    const exists = values.some(
      (item) => item.toLowerCase() === cleaned.toLowerCase()
    );
    if (exists) {
      setDraft("");
      return;
    }
    onChange([...values, cleaned]);
    setDraft("");
  }

  function removeTag(target: string) {
    onChange(values.filter((item) => item !== target));
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTag(draft);
    } else if (event.key === "Backspace" && !draft && values.length > 0) {
      onChange(values.slice(0, -1));
    }
  }

  const remainingSuggestions = (suggestions ?? []).filter(
    (item) => !values.some((v) => v.toLowerCase() === item.toLowerCase())
  );

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-[var(--ink-secondary)]"
        >
          {label}
        </label>
        <span className="text-[11px] font-medium text-[var(--ink-muted)]">
          {values.length}/{maxItems}
        </span>
      </div>

      {hint ? (
        <p className="text-xs text-[var(--ink-muted)]">{hint}</p>
      ) : null}

      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={values.length >= maxItems}
          placeholder={
            values.length >= maxItems
              ? `Maximum of ${maxItems} reached`
              : placeholder
          }
          className="h-11 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)] disabled:opacity-60"
        />
        <button
          type="button"
          onClick={() => addTag(draft)}
          disabled={!draft.trim() || values.length >= maxItems}
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)] disabled:opacity-45"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
          <span>Add</span>
        </button>
      </div>

      {values.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pt-1">
          <AnimatePresence initial={false}>
            {values.map((item) => (
              <motion.span
                key={item}
                layout={!prefersReducedMotion}
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }
                }
                animate={
                  prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }
                }
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0.14 }
                    : { type: "spring", bounce: 0, duration: 0.24 }
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] py-1 pl-3 pr-2 text-xs font-semibold text-[var(--ink-primary)]"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => removeTag(item)}
                  aria-label={`Remove ${item}`}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full transition-colors hover:bg-[var(--accent-primary)] hover:text-[var(--ink-inverse)]"
                >
                  <Xmark className="h-3 w-3" strokeWidth={2.2} />
                </button>
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
      ) : null}

      {remainingSuggestions.length > 0 && values.length < maxItems ? (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-medium text-[var(--ink-muted)]">
            Suggestions:
          </span>
          {remainingSuggestions.slice(0, 6).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => addTag(item)}
              className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent-border)] hover:bg-[var(--surface-stone)] hover:text-[var(--ink-primary)]"
            >
              + {item}
            </button>
          ))}
        </div>
      ) : null}

      {error ? (
        <p className="text-xs font-medium text-[#be123c]">{error}</p>
      ) : null}
    </div>
  );
}
