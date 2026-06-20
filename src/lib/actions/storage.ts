"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, Attachment } from "@/types";

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/svg+xml", "application/pdf", "application/zip"];
const MAX_SIZE = 50 * 1024 * 1024; // 50MB

export async function uploadAttachment(
  formData: FormData,
  opts: { projectId?: string; versionId?: string; bucket?: string }
): Promise<ActionResult<Attachment>> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const file = formData.get("file") as File;
  if (!file) return { error: "No file provided" };
  if (!ALLOWED_TYPES.includes(file.type)) return { error: "File type not allowed" };
  if (file.size > MAX_SIZE) return { error: "File size exceeds 50MB limit" };

  const bucket = opts.bucket ?? "project-assets";
  const ext = file.name.split(".").pop();
  const storageKey = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { error: uploadError } = await supabase.storage.from(bucket).upload(storageKey, file);
  if (uploadError) return { error: uploadError.message };

  const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(storageKey);

  const { data, error } = await supabase
    .from("attachments")
    .insert({
      project_id: opts.projectId ?? null,
      version_id: opts.versionId ?? null,
      name: file.name,
      file_name: file.name,
      file_type: file.type,
      file_size: file.size,
      storage_key: storageKey,
      public_url: urlData.publicUrl,
      uploaded_by_id: user.id,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  if (opts.projectId) {
    await supabase.from("activities").insert({
      project_id: opts.projectId,
      version_id: opts.versionId ?? null,
      user_id: user.id,
      type: "FILE_UPLOADED",
      metadata: { fileName: file.name },
    });
  }

  if (opts.projectId) revalidatePath(`/projects/${opts.projectId}`);
  return {
    data: {
      id: data.id, projectId: data.project_id, versionId: data.version_id,
      name: data.name, fileName: data.file_name, fileType: data.file_type,
      fileSize: data.file_size, storageKey: data.storage_key, publicUrl: data.public_url,
      uploadedById: data.uploaded_by_id, createdAt: data.created_at,
    },
  };
}

export async function deleteAttachment(attachmentId: string, storageKey: string, bucket = "project-assets"): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  await supabase.storage.from(bucket).remove([storageKey]);
  const { error } = await supabase
    .from("attachments")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", attachmentId);

  if (error) return { error: error.message };
  return {};
}

export async function uploadVersionCover(formData: FormData, versionId: string, projectId: string): Promise<ActionResult<string>> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const file = formData.get("file") as File;
  if (!file) return { error: "No file provided" };

  const ext = file.name.split(".").pop();
  const storageKey = `${user.id}/${versionId}.${ext}`;
  const { error: uploadError } = await supabase.storage.from("version-covers").upload(storageKey, file, { upsert: true });
  if (uploadError) return { error: uploadError.message };

  const { data: urlData } = supabase.storage.from("version-covers").getPublicUrl(storageKey);
  await supabase.from("project_versions").update({ cover_image: urlData.publicUrl }).eq("id", versionId);

  revalidatePath(`/projects/${projectId}/versions/${versionId}`);
  return { data: urlData.publicUrl };
}
