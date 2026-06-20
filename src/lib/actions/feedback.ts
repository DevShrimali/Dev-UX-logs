"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createFeedbackSchema, updateFeedbackSchema, createCommentSchema } from "@/lib/validations";
import type { ActionResult, Feedback, Comment } from "@/types";

async function getCurrentUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return { supabase, user };
}

export async function createFeedback(versionId: string, projectId: string, input: unknown): Promise<ActionResult<Feedback>> {
  const parsed = createFeedbackSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const { supabase, user } = await getCurrentUser();
  const { data, error } = await supabase
    .from("feedback")
    .insert({
      version_id: versionId,
      author_id: user.id,
      content: parsed.data.content,
      category: parsed.data.category,
      section: parsed.data.section ?? null,
      x_pos: parsed.data.xPos ?? null,
      y_pos: parsed.data.yPos ?? null,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  await supabase.from("activities").insert({ project_id: projectId, version_id: versionId, user_id: user.id, type: "FEEDBACK_ADDED" });
  revalidatePath(`/projects/${projectId}/versions/${versionId}`);
  revalidatePath(`/feedback`);
  return { data: transformFeedback(data) };
}

export async function updateFeedback(feedbackId: string, projectId: string, versionId: string, input: unknown): Promise<ActionResult<Feedback>> {
  const parsed = updateFeedbackSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const { supabase, user } = await getCurrentUser();
  const updateData: Record<string, unknown> = {};
  if (parsed.data.content !== undefined) updateData.content = parsed.data.content;
  if (parsed.data.category !== undefined) updateData.category = parsed.data.category;
  if (parsed.data.status !== undefined) {
    updateData.status = parsed.data.status;
    if (parsed.data.status === "RESOLVED") {
      updateData.resolved_at = new Date().toISOString();
      updateData.resolved_by_id = user.id;
      await supabase.from("activities").insert({ project_id: projectId, version_id: versionId, user_id: user.id, type: "FEEDBACK_RESOLVED" });
    }
  }

  const { data, error } = await supabase
    .from("feedback")
    .update(updateData)
    .eq("id", feedbackId)
    .select()
    .single();

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/versions/${versionId}`);
  revalidatePath(`/feedback`);
  return { data: transformFeedback(data) };
}

export async function deleteFeedback(feedbackId: string, projectId: string, versionId: string): Promise<ActionResult> {
  const { supabase } = await getCurrentUser();
  const { error } = await supabase
    .from("feedback")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", feedbackId);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/versions/${versionId}`);
  return {};
}

export async function createComment(feedbackId: string, projectId: string, versionId: string, input: unknown): Promise<ActionResult<Comment>> {
  const parsed = createCommentSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const { supabase, user } = await getCurrentUser();
  const { data, error } = await supabase
    .from("comments")
    .insert({ feedback_id: feedbackId, author_id: user.id, content: parsed.data.content })
    .select()
    .single();

  if (error) return { error: error.message };

  await supabase.from("activities").insert({ project_id: projectId, user_id: user.id, type: "COMMENT_ADDED" });
  revalidatePath(`/projects/${projectId}/versions/${versionId}`);
  return { data: transformComment(data) };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformFeedback(row: any): Feedback {
  return {
    id: row.id, versionId: row.version_id, authorId: row.author_id,
    content: row.content, category: row.category, status: row.status,
    xPos: row.x_pos, yPos: row.y_pos, resolvedAt: row.resolved_at,
    resolvedById: row.resolved_by_id, createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformComment(row: any): Comment {
  return { id: row.id, feedbackId: row.feedback_id, authorId: row.author_id, content: row.content, createdAt: row.created_at, updatedAt: row.updated_at };
}
