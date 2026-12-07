"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuthenticatedAdmin, isAdminUser } from "@/lib/admin/auth";
import { createAdminClient } from "@/lib/supabase/admin";

const userIdInputSchema = z.object({
  userId: z.string().uuid("Invalid user identifier."),
});

const feedbackIdInputSchema = z.object({
  feedbackId: z.string().uuid("Invalid feedback identifier."),
});

const toggleSuspendSchema = z.object({
  userId: z.string().uuid("Invalid user identifier."),
  suspend: z.boolean(),
});

export type AdminActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

export async function toggleUserSuspensionAction(input: {
  userId: string;
  suspend: boolean;
}): Promise<AdminActionResult> {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return { ok: false, error: "Admin authorization required." };
  }

  const parsed = toggleSuspendSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid user selection." };
  }

  if (parsed.data.userId === admin.id) {
    return { ok: false, error: "You cannot suspend your own admin account." };
  }

  const supabase = createAdminClient();
  const { data: targetData, error: targetError } =
    await supabase.auth.admin.getUserById(parsed.data.userId);

  if (targetError || !targetData?.user) {
    return { ok: false, error: "User account not found." };
  }

  if (isAdminUser(targetData.user)) {
    return { ok: false, error: "Cannot suspend another administrator account." };
  }

  const { error } = await supabase.auth.admin.updateUserById(
    parsed.data.userId,
    {
      ban_duration: parsed.data.suspend ? "876000h" : "none",
    }
  );

  if (error) {
    return {
      ok: false,
      error: "Failed to update user account status. Please try again.",
    };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/users");
  return {
    ok: true,
    message: parsed.data.suspend
      ? "User account suspended."
      : "User account restored.",
  };
}

export async function deleteUserAction(input: {
  userId: string;
}): Promise<AdminActionResult> {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return { ok: false, error: "Admin authorization required." };
  }

  const parsed = userIdInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid user identifier." };
  }

  if (parsed.data.userId === admin.id) {
    return { ok: false, error: "You cannot delete your own admin account." };
  }

  const supabase = createAdminClient();
  const { data: targetData, error: targetError } =
    await supabase.auth.admin.getUserById(parsed.data.userId);

  if (targetError || !targetData?.user) {
    return { ok: false, error: "User account not found." };
  }

  if (isAdminUser(targetData.user)) {
    return { ok: false, error: "Cannot delete another administrator account." };
  }

  const { error } = await supabase.auth.admin.deleteUser(parsed.data.userId);
  if (error) {
    return {
      ok: false,
      error: "Failed to delete user account. Please try again.",
    };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/users");
  return { ok: true, message: "User account permanently deleted." };
}

export async function deleteFeedbackAction(input: {
  feedbackId: string;
}): Promise<AdminActionResult> {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return { ok: false, error: "Admin authorization required." };
  }

  const parsed = feedbackIdInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid feedback selection." };
  }

  const supabase = createAdminClient();
  const { data: existing, error: fetchError } = await supabase
    .from("feedback_submissions")
    .select("id, attachment_path")
    .eq("id", parsed.data.feedbackId)
    .maybeSingle();

  if (fetchError || !existing) {
    return { ok: false, error: "Feedback entry not found." };
  }

  if (existing.attachment_path) {
    await supabase.storage
      .from("feedback-attachments")
      .remove([existing.attachment_path]);
  }

  const { error: deleteError } = await supabase
    .from("feedback_submissions")
    .delete()
    .eq("id", parsed.data.feedbackId);

  if (deleteError) {
    return {
      ok: false,
      error: "Failed to delete feedback entry. Please try again.",
    };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/feedback");
  return { ok: true, message: "Feedback entry deleted." };
}
