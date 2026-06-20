import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { NewVersionForm } from "@/components/versions/new-version-form";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "New Version" };

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function NewVersionPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: project } = await supabase
    .from("projects")
    .select("name, clients(name)")
    .eq("id", id)
    .is("deleted_at", null)
    .single();

  if (!project) notFound();

  return (
    <NewVersionForm
      projectId={id}
      projectName={project.name}
      clientName={(project as any).clients?.name || null}
    />
  );
}
