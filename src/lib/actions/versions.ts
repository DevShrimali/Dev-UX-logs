"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createVersionSchema, updateVersionSchema } from "@/lib/validations";
import { generateVersionNumber } from "@/lib/utils";
import type { ActionResult, ProjectVersion } from "@/types";

async function getCurrentUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return { supabase, user };
}

export async function createVersion(projectId: string, input: unknown): Promise<ActionResult<ProjectVersion>> {
  const parsed = createVersionSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const { supabase, user } = await getCurrentUser();

  // Get existing version numbers to auto-increment
  const { data: existing } = await supabase
    .from("project_versions")
    .select("version_number")
    .eq("project_id", projectId)
    .is("deleted_at", null);

  const versionNumber = generateVersionNumber((existing ?? []).map((v) => v.version_number));

  const { data, error } = await supabase
    .from("project_versions")
    .insert({
      project_id: projectId,
      version_number: versionNumber,
      version_name: parsed.data.versionName || null,
      figma_url: parsed.data.figmaUrl || null,
      live_url: parsed.data.liveUrl || null,
      cover_image: parsed.data.coverImage || null,
      changelog: parsed.data.changelog || null,
      designer_notes: parsed.data.designerNotes || null,
      status: parsed.data.status,
      release_date: parsed.data.releaseDate || null,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  await supabase.from("activities").insert({
    project_id: projectId,
    version_id: data.id,
    user_id: user.id,
    type: "VERSION_CREATED",
    metadata: { versionNumber, name: parsed.data.versionName },
  });

  revalidatePath(`/projects/${projectId}`);
  revalidatePath(`/projects/${projectId}/versions`);
  return { data: transformVersion(data) };
}

export async function updateVersion(projectId: string, versionId: string, input: unknown): Promise<ActionResult<ProjectVersion>> {
  const parsed = updateVersionSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const { supabase, user } = await getCurrentUser();

  // Save history snapshot before update
  const { data: current } = await supabase
    .from("project_versions")
    .select("*")
    .eq("id", versionId)
    .single();

  if (current) {
    const changedFields = Object.keys(parsed.data).filter((k) => {
      const mappedKey = k.replace(/([A-Z])/g, "_$1").toLowerCase();
      return (current as Record<string, unknown>)[mappedKey] !== (parsed.data as Record<string, unknown>)[k];
    });
    if (changedFields.length > 0) {
      await supabase.from("version_history").insert({
        version_id: versionId,
        snapshot: current,
        changed_fields: changedFields,
        changed_by_id: user.id,
      });
    }
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.versionName !== undefined) updateData.version_name = parsed.data.versionName || null;
  if (parsed.data.figmaUrl !== undefined) updateData.figma_url = parsed.data.figmaUrl || null;
  if (parsed.data.liveUrl !== undefined) updateData.live_url = parsed.data.liveUrl || null;
  if (parsed.data.changelog !== undefined) updateData.changelog = parsed.data.changelog || null;
  if (parsed.data.designerNotes !== undefined) updateData.designer_notes = parsed.data.designerNotes || null;
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.releaseDate !== undefined) updateData.release_date = parsed.data.releaseDate || null;

  // Handle approval
  if (parsed.data.status === "APPROVED") {
    updateData.approved_at = new Date().toISOString();
    updateData.approved_by_id = user.id;
    await supabase.from("activities").insert({ project_id: projectId, version_id: versionId, user_id: user.id, type: "VERSION_APPROVED" });
  }

  const { data, error } = await supabase
    .from("project_versions")
    .update(updateData)
    .eq("id", versionId)
    .select()
    .single();

  if (error) return { error: error.message };

  await supabase.from("activities").insert({ project_id: projectId, version_id: versionId, user_id: user.id, type: "VERSION_UPDATED" });
  revalidatePath(`/projects/${projectId}`);
  revalidatePath(`/projects/${projectId}/versions/${versionId}`);
  return { data: transformVersion(data) };
}

export async function deleteVersion(projectId: string, versionId: string): Promise<ActionResult> {
  const { supabase, user } = await getCurrentUser();
  const { error } = await supabase
    .from("project_versions")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", versionId);

  if (error) return { error: error.message };

  await supabase.from("activities").insert({ project_id: projectId, version_id: versionId, user_id: user.id, type: "VERSION_UPDATED", metadata: { action: "deleted" } });
  revalidatePath(`/projects/${projectId}/versions`);
  return {};
}

export async function restoreVersion(projectId: string, versionId: string, historyId: string): Promise<ActionResult<ProjectVersion>> {
  const { supabase, user } = await getCurrentUser();
  const { data: historyEntry } = await supabase
    .from("version_history")
    .select("snapshot")
    .eq("id", historyId)
    .single();

  if (!historyEntry) return { error: "History entry not found" };

  const snapshot = historyEntry.snapshot as Record<string, unknown>;
  const { data, error } = await supabase
    .from("project_versions")
    .update({
      version_name: snapshot.version_name,
      figma_url: snapshot.figma_url,
      live_url: snapshot.live_url,
      changelog: snapshot.changelog,
      designer_notes: snapshot.designer_notes,
      status: snapshot.status,
    })
    .eq("id", versionId)
    .select()
    .single();

  if (error) return { error: error.message };

  await supabase.from("activities").insert({ project_id: projectId, version_id: versionId, user_id: user.id, type: "VERSION_UPDATED", metadata: { action: "restored", fromHistoryId: historyId } });
  revalidatePath(`/projects/${projectId}/versions/${versionId}`);
  return { data: transformVersion(data) };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformVersion(row: any): ProjectVersion {
  return {
    id: row.id,
    projectId: row.project_id,
    versionNumber: row.version_number,
    versionName: row.version_name,
    status: row.status,
    coverImage: row.cover_image,
    figmaUrl: row.figma_url,
    liveUrl: row.live_url,
    changelog: row.changelog,
    designerNotes: row.designer_notes,
    releaseDate: row.release_date,
    approvedAt: row.approved_at,
    approvedById: row.approved_by_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function fetchMetaImage(url: string): Promise<ActionResult<string>> {
  try {
    let targetUrl = url.trim();
    if (!targetUrl) return { error: "URL is empty" };
    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = "https://" + targetUrl;
    }

    const res = await fetch(targetUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/100.0.0.0 Safari/537.36"
      },
      next: { revalidate: 3600 }
    });

    if (!res.ok) {
      return { error: `Failed to fetch URL: ${res.statusText}` };
    }

    const html = await res.text();

    const ogImageMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ||
                         html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:image["']/i);
    
    if (ogImageMatch && ogImageMatch[1]) {
      return { data: resolveUrl(targetUrl, ogImageMatch[1]) };
    }

    const twitterImageMatch = html.match(/<meta[^>]*name=["']twitter:image["'][^>]*content=["']([^"']+)["']/i) ||
                               html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']twitter:image["']/i);

    if (twitterImageMatch && twitterImageMatch[1]) {
      return { data: resolveUrl(targetUrl, twitterImageMatch[1]) };
    }

    const imageSrcMatch = html.match(/<link[^>]*rel=["']image_src["'][^>]*href=["']([^"']+)["']/i);
    if (imageSrcMatch && imageSrcMatch[1]) {
      return { data: resolveUrl(targetUrl, imageSrcMatch[1]) };
    }

    return { error: "No preview image meta tag found on this website" };
  } catch (err: any) {
    return { error: err.message || "Failed to retrieve website meta tags" };
  }
}

function resolveUrl(baseUrl: string, relativeUrl: string): string {
  try {
    return new URL(relativeUrl, baseUrl).href;
  } catch {
    return relativeUrl;
  }
}
