"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createProjectSchema, updateProjectSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";
import type { ActionResult, Project } from "@/types";

async function getCurrentUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return { supabase, user };
}

async function logActivity(
  supabase: Awaited<ReturnType<typeof createClient>>,
  opts: { projectId?: string; versionId?: string; userId: string; type: string; metadata?: Record<string, unknown> }
) {
  await supabase.from("activities").insert({
    project_id: opts.projectId,
    version_id: opts.versionId,
    user_id: opts.userId,
    type: opts.type,
    metadata: opts.metadata ?? null,
  });
}

export async function createProject(input: unknown): Promise<ActionResult<Project>> {
  const parsed = createProjectSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const { supabase, user } = await getCurrentUser();
  const { data, error } = await supabase
    .from("projects")
    .insert({
      name: parsed.data.name,
      slug: slugify(parsed.data.name) + "-" + Date.now().toString(36),
      description: parsed.data.description,
      brief: parsed.data.brief,
      goals: parsed.data.goals,
      requirements: parsed.data.requirements,
      status: parsed.data.status,
      priority: parsed.data.priority,
      client_id: parsed.data.clientId || null,
      tags: parsed.data.tags,
      start_date: parsed.data.startDate || null,
      end_date: parsed.data.endDate || null,
      delivery_date: parsed.data.deliveryDate || null,
      owner_id: user.id,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  await logActivity(supabase, { projectId: data.id, userId: user.id, type: "PROJECT_CREATED", metadata: { name: data.name } });
  revalidatePath("/dashboard");
  revalidatePath("/projects");
  return { data: transformProject(data) };
}

export async function updateProject(projectId: string, input: unknown): Promise<ActionResult<Project>> {
  const parsed = updateProjectSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const { supabase, user } = await getCurrentUser();
  const updateData: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) { updateData.name = parsed.data.name; updateData.slug = slugify(parsed.data.name) + "-" + Date.now().toString(36); }
  if (parsed.data.description !== undefined) updateData.description = parsed.data.description;
  if (parsed.data.brief !== undefined) updateData.brief = parsed.data.brief;
  if (parsed.data.goals !== undefined) updateData.goals = parsed.data.goals;
  if (parsed.data.requirements !== undefined) updateData.requirements = parsed.data.requirements;
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.priority !== undefined) updateData.priority = parsed.data.priority;
  if (parsed.data.clientId !== undefined) updateData.client_id = parsed.data.clientId || null;
  if (parsed.data.tags !== undefined) updateData.tags = parsed.data.tags;
  if (parsed.data.startDate !== undefined) updateData.start_date = parsed.data.startDate || null;
  if (parsed.data.endDate !== undefined) updateData.end_date = parsed.data.endDate || null;
  if (parsed.data.deliveryDate !== undefined) updateData.delivery_date = parsed.data.deliveryDate || null;

  const { data, error } = await supabase
    .from("projects")
    .update(updateData)
    .eq("id", projectId)
    .select()
    .single();

  if (error) return { error: error.message };

  await logActivity(supabase, { projectId, userId: user.id, type: "PROJECT_UPDATED" });
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/projects");
  return { data: transformProject(data) };
}

export async function deleteProject(projectId: string): Promise<ActionResult> {
  const { supabase, user } = await getCurrentUser();
  const { error } = await supabase
    .from("projects")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", projectId);

  if (error) return { error: error.message };

  await logActivity(supabase, { projectId, userId: user.id, type: "PROJECT_DELETED" });
  revalidatePath("/projects");
  redirect("/projects");
}

export async function archiveProject(projectId: string): Promise<ActionResult> {
  const { supabase, user } = await getCurrentUser();
  const { error } = await supabase
    .from("projects")
    .update({ status: "ARCHIVED", archived_at: new Date().toISOString() })
    .eq("id", projectId);

  if (error) return { error: error.message };

  await logActivity(supabase, { projectId, userId: user.id, type: "PROJECT_ARCHIVED" });
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/projects");
  return {};
}

export async function duplicateProject(projectId: string): Promise<ActionResult<Project>> {
  const { supabase, user } = await getCurrentUser();
  const { data: source, error: fetchError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .single();

  if (fetchError) return { error: fetchError.message };

  const { data, error } = await supabase
    .from("projects")
    .insert({
      name: `${source.name} (Copy)`,
      slug: slugify(source.name) + "-copy-" + Date.now().toString(36),
      description: source.description,
      brief: source.brief,
      goals: source.goals,
      requirements: source.requirements,
      status: "DRAFT",
      priority: source.priority,
      client_id: source.client_id,
      tags: source.tags,
      owner_id: user.id,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  await logActivity(supabase, { projectId: data.id, userId: user.id, type: "PROJECT_CREATED", metadata: { duplicatedFrom: projectId } });
  revalidatePath("/projects");
  return { data: transformProject(data) };
}

export async function toggleProjectShare(
  projectId: string,
  makePublic: boolean
): Promise<ActionResult & { shareUrl?: string }> {
  const { supabase } = await getCurrentUser();

  let shareToken: string | null = null;
  if (makePublic) {
    // Generate a random token if turning on
    const { data: existing } = await supabase
      .from("projects")
      .select("share_token")
      .eq("id", projectId)
      .single();
    shareToken = existing?.share_token ?? crypto.randomUUID();
  }

  const { error } = await supabase
    .from("projects")
    .update({
      is_public: makePublic,
      share_token: makePublic ? shareToken : null,
    })
    .eq("id", projectId);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}`);
  const shareUrl = shareToken
    ? `${process.env.NEXT_PUBLIC_APP_URL}/share/${shareToken}`
    : undefined;
  return { shareUrl };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformProject(row: any): Project {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    brief: row.brief,
    goals: row.goals,
    requirements: row.requirements,
    status: row.status,
    priority: row.priority,
    coverImage: row.cover_image,
    tags: row.tags ?? [],
    startDate: row.start_date,
    endDate: row.end_date,
    deliveryDate: row.delivery_date,
    ownerId: row.owner_id,
    clientId: row.client_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    archivedAt: row.archived_at,
  };
}
