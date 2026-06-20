"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createClientSchema, updateClientSchema } from "@/lib/validations";
import type { ActionResult, Client } from "@/types";

async function getSupabase() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return { supabase, user };
}

export async function createClientRecord(input: unknown): Promise<ActionResult<Client>> {
  const parsed = createClientSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const { supabase } = await getSupabase();
  const { data, error } = await supabase
    .from("clients")
    .insert({
      name: parsed.data.name,
      email: parsed.data.email,
      company: parsed.data.company || null,
      phone: parsed.data.phone || null,
      website: parsed.data.website || null,
      notes: parsed.data.notes || null,
    })
    .select()
    .single();

  if (error) return { error: error.message };
  revalidatePath("/clients");
  return { data: transformClient(data) };
}

export async function updateClientRecord(clientId: string, input: unknown): Promise<ActionResult<Client>> {
  const parsed = updateClientSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const { supabase } = await getSupabase();
  const { data, error } = await supabase
    .from("clients")
    .update({
      name: parsed.data.name,
      email: parsed.data.email,
      company: parsed.data.company || null,
      phone: parsed.data.phone || null,
      website: parsed.data.website || null,
      notes: parsed.data.notes || null,
    })
    .eq("id", clientId)
    .select()
    .single();

  if (error) return { error: error.message };
  revalidatePath("/clients");
  revalidatePath(`/clients/${clientId}`);
  return { data: transformClient(data) };
}

export async function deleteClientRecord(clientId: string): Promise<ActionResult> {
  const { supabase } = await getSupabase();
  const { error } = await supabase
    .from("clients")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", clientId);

  if (error) return { error: error.message };
  revalidatePath("/clients");
  return {};
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformClient(row: any): Client {
  return {
    id: row.id, name: row.name, email: row.email, company: row.company,
    avatar: row.avatar, phone: row.phone, website: row.website, notes: row.notes,
    userId: row.user_id, createdAt: row.created_at, updatedAt: row.updated_at,
  };
}
