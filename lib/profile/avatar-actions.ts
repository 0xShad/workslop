"use server";

import { revalidatePath, updateTag } from "next/cache";
import { userCacheTag } from "@/lib/cache/tags";
import { createClient } from "@/lib/supabase/server";
import {
  AVATAR_BUCKET,
  extractOwnedAvatarStoragePath,
  validateAvatarMeta,
} from "@/lib/profile/schemas";

export type UploadAvatarResult =
  | { ok: true; avatarUrl: string }
  | { ok: false; error: string };

export type RemoveAvatarResult =
  | { ok: true }
  | { ok: false; error: string };

function revalidateAvatarPaths(userId: string) {
  updateTag(userCacheTag("profile", userId));
  revalidatePath("/app");
  revalidatePath("/app/profile");
  revalidatePath("/app/settings");
}

export async function uploadAvatarAction(
  formData: FormData
): Promise<UploadAvatarResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "You must be signed in to upload a profile picture.",
    };
  }

  const entry = formData.get("avatar");
  if (!(entry instanceof File)) {
    return { ok: false, error: "Please select an image file to upload." };
  }

  const validation = validateAvatarMeta({
    type: entry.type,
    size: entry.size,
  });

  if (!validation.ok) {
    return { ok: false, error: validation.error };
  }

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const previousStoragePath = extractOwnedAvatarStoragePath(
    currentProfile?.avatar_url,
    user.id
  );

  const objectPath = `${user.id}/avatar-${Date.now()}.${validation.ext}`;
  const buffer = Buffer.from(await entry.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(objectPath, buffer, {
      contentType: validation.mimeType,
      cacheControl: "3600",
      upsert: true,
    });

  if (uploadError) {
    return {
      ok: false,
      error: "We couldn't upload your photo right now. Please try again.",
    };
  }

  const { data: publicUrlData } = supabase.storage
    .from(AVATAR_BUCKET)
    .getPublicUrl(objectPath);

  const avatarUrl = publicUrlData.publicUrl;

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ avatar_url: avatarUrl })
    .eq("id", user.id);

  if (updateError) {
    // Roll back the uploaded file if profile update failed.
    await supabase.storage.from(AVATAR_BUCKET).remove([objectPath]);
    return {
      ok: false,
      error: "Your photo uploaded, but we couldn't save it to your profile.",
    };
  }

  if (previousStoragePath && previousStoragePath !== objectPath) {
    await supabase.storage.from(AVATAR_BUCKET).remove([previousStoragePath]);
  }

  revalidateAvatarPaths(user.id);
  return { ok: true, avatarUrl };
}

export async function removeAvatarAction(): Promise<RemoveAvatarResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "You must be signed in to remove your profile picture.",
    };
  }

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const previousStoragePath = extractOwnedAvatarStoragePath(
    currentProfile?.avatar_url,
    user.id
  );

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ avatar_url: "" })
    .eq("id", user.id);

  if (updateError) {
    return {
      ok: false,
      error: "We couldn't remove your profile picture right now.",
    };
  }

  if (previousStoragePath) {
    await supabase.storage.from(AVATAR_BUCKET).remove([previousStoragePath]);
  }

  revalidateAvatarPaths(user.id);
  return { ok: true };
}
