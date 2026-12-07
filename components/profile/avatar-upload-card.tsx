"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Trash, Upload, WarningCircle } from "iconoir-react";
import { UserAvatar } from "@/components/ui/user-avatar";
import {
  removeAvatarAction,
  uploadAvatarAction,
} from "@/lib/profile/avatar-actions";
import {
  AVATAR_ALLOWED_MIME_TYPES,
  validateAvatarMeta,
} from "@/lib/profile/schemas";
import { getUserInitials } from "@/lib/dashboard/readiness";

interface AvatarUploadCardProps {
  initialAvatarUrl?: string;
  fullName: string;
  userEmail?: string;
  onSuccessToast?: (message: string) => void;
}

export function AvatarUploadCard({
  initialAvatarUrl,
  fullName,
  userEmail,
  onSuccessToast,
}: AvatarUploadCardProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string>(initialAvatarUrl ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, startUploading] = useTransition();
  const [isRemoving, startRemoving] = useTransition();

  const initials = getUserInitials(fullName, userEmail);
  const busy = isUploading || isRemoving;

  function processFile(file: File | undefined) {
    if (!file) return;
    setError(null);

    const check = validateAvatarMeta({ type: file.type, size: file.size });
    if (!check.ok) {
      setError(check.error);
      return;
    }

    const formData = new FormData();
    formData.set("avatar", file);

    startUploading(async () => {
      const result = await uploadAvatarAction(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      setAvatarUrl(result.avatarUrl);
      onSuccessToast?.("Profile picture updated");
      router.refresh();
    });
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    processFile(file);
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (busy) return;
    const file = event.dataTransfer.files?.[0];
    processFile(file);
  }

  function handleRemove() {
    if (!avatarUrl || busy) return;
    setError(null);

    startRemoving(async () => {
      const result = await removeAvatarAction();
      if (!result.ok) {
        setError(result.error);
        return;
      }

      setAvatarUrl("");
      onSuccessToast?.("Profile picture removed");
      router.refresh();
    });
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!busy) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`rounded-[22px] border transition-colors p-5 sm:p-6 ${
        isDragging
          ? "border-[var(--ink-primary)] bg-[var(--surface-stone)]"
          : "border-transparent bg-[var(--surface-cream)]"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <UserAvatar
              src={avatarUrl}
              alt={fullName || "Profile picture"}
              initials={initials}
              className="h-[72px] w-[72px]"
              textClassName="text-xl font-bold"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy}
              aria-label="Upload profile picture"
              className="absolute -bottom-0.5 -right-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#0b0c0b] text-white shadow-sm transition-transform hover:scale-105 disabled:opacity-50 dark:bg-white dark:text-[#0b0c0b]"
            >
              <Camera className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </div>

          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
              Profile picture
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              JPG, PNG, or WebP up to 2 MB. Shown on your profile, account bar,
              and 3D Career Pass.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept={AVATAR_ALLOWED_MIME_TYPES.join(",")}
            onChange={handleFileChange}
            className="sr-only"
            aria-label="Choose profile picture file"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
            className="inline-flex h-9 items-center gap-1.5 rounded-[12px] bg-[var(--ink-primary)] px-3.5 text-xs font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-55"
          >
            <Upload className="h-3.5 w-3.5" strokeWidth={2.2} />
            <span>
              {isUploading
                ? "Uploading…"
                : avatarUrl
                  ? "Change photo"
                  : "Upload photo"}
            </span>
          </button>

          {avatarUrl ? (
            <button
              type="button"
              onClick={handleRemove}
              disabled={busy}
              className="inline-flex h-9 items-center gap-1.5 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-stone)] hover:text-[var(--ink-primary)] disabled:cursor-not-allowed disabled:opacity-55"
            >
              <Trash className="h-3.5 w-3.5" strokeWidth={2} />
              <span>{isRemoving ? "Removing…" : "Remove"}</span>
            </button>
          ) : null}
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-2.5 text-xs font-medium text-[#be123c]"
        >
          <WarningCircle className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}
