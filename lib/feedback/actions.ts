"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  ALLOWED_FEEDBACK_IMAGE_TYPES,
  MAX_FEEDBACK_IMAGE_BYTES,
  submitFeedbackSchema,
  type FeedbackSubmissionRecord,
} from "@/lib/feedback/schemas";

export type SubmitFeedbackResult =
  | { ok: true; submission: FeedbackSubmissionRecord }
  | { ok: false; error: string };

const MIME_TO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function submitFeedbackAction(
  formData: FormData
): Promise<SubmitFeedbackResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: "Please sign in to submit feedback." };
  }

  const parsed = submitFeedbackSchema.safeParse({
    category: formData.get("category"),
    title: formData.get("title"),
    message: formData.get("message"),
    pagePath: formData.get("pagePath") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid feedback details.",
    };
  }

  let attachmentPath: string | null = null;
  const rawFile = formData.get("attachment");

  if (rawFile instanceof File && rawFile.size > 0) {
    if (
      !(ALLOWED_FEEDBACK_IMAGE_TYPES as readonly string[]).includes(
        rawFile.type
      )
    ) {
      return {
        ok: false,
        error: "Screenshot must be a PNG, JPG, WebP, or GIF image.",
      };
    }

    if (rawFile.size > MAX_FEEDBACK_IMAGE_BYTES) {
      return {
        ok: false,
        error: "Screenshot must be 5 MB or smaller.",
      };
    }

    const ext = MIME_TO_EXT[rawFile.type] ?? "png";
    const storagePath = `${user.id}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("feedback-attachments")
      .upload(storagePath, rawFile, {
        contentType: rawFile.type,
        upsert: false,
      });

    if (uploadError) {
      return {
        ok: false,
        error: "Could not upload screenshot. Please try again.",
      };
    }

    attachmentPath = storagePath;
  }

  const { data, error: insertError } = await supabase
    .from("feedback_submissions")
    .insert({
      user_id: user.id,
      category: parsed.data.category,
      title: parsed.data.title,
      message: parsed.data.message,
      page_path: parsed.data.pagePath,
      attachment_path: attachmentPath,
    })
    .select(
      "id, user_id, category, title, message, page_path, attachment_path, created_at"
    )
    .single();

  if (insertError || !data) {
    return {
      ok: false,
      error: "Could not save your feedback right now. Please try again.",
    };
  }

  revalidatePath("/app/feedback");

  return {
    ok: true,
    submission: data as FeedbackSubmissionRecord,
  };
}
