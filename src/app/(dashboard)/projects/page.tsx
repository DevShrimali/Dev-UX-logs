import Link from "next/link";
import { Plus, FolderOpen, GitBranch, MessageSquare } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UrlSearchFilter, UrlSelectFilter } from "@/components/shared/url-filter";
import { formatRelativeDate, statusColors, cn } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Projects" };

interface PageProps {
  searchParams: Promise<{ q?: string; status?: string }>;
}

const getProjectGradient = (name: string) => {
  const gradients = [
    "from-blue-600 to-indigo-700",
    "from-violet-600 to-purple-800",
    "from-emerald-500 to-teal-700",
    "from-rose-500 to-pink-600",
    "from-amber-500 to-orange-600",
    "from-cyan-500 to-blue-700",
    "from-fuchsia-600 to-pink-700",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % gradients.length;
  return gradients[index];
};

export default async function ProjectsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("projects")
    .select(`
      id, name, description, status, priority, cover_image, updated_at, delivery_date,
      clients(name),
      project_versions(id, version_number, version_name, status, cover_image, created_at, feedback(id, status))
    `)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  if (params.q) query = query.ilike("name", `%${params.q}%`);
  if (params.status && params.status !== "ALL") query = query.eq("status", params.status);

  const { data } = await query;
  const projects = (data ?? []) as any[];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Projects</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {projects.length} project{projects.length !== 1 ? "s" : ""}
            {params.q && ` matching "${params.q}"`}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <UrlSearchFilter placeholder="Search projects…" />
        <UrlSelectFilter
          paramName="status"
          defaultValue="ALL"
          showIcon
          options={[
            { value: "ALL",       label: "All Statuses" },
            { value: "DRAFT",     label: "Draft" },
            { value: "IN_PROGRESS", label: "In Progress" },
            { value: "REVIEW",    label: "Review" },
            { value: "APPROVED",  label: "Approved" },
            { value: "DELIVERED", label: "Delivered" },
            { value: "ARCHIVED",  label: "Archived" },
          ]}
        />
      </div>

      {/* Grid */}
      {projects.length === 0 && params.q ? (
        <div className="rounded-2xl border border-dashed py-20 flex flex-col items-center gap-3">
          <div className="rounded-2xl bg-muted p-4">
            <FolderOpen className="h-7 w-7 text-muted-foreground/60" />
          </div>
          <div className="text-center">
            <p className="font-medium text-sm">No projects found</p>
            <p className="text-sm text-muted-foreground mt-1">
              No results for "{params.q}"
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {/* New Project Card Trigger */}
          {!params.q && (
            <Link href="/projects/new">
              <div className="group rounded-2xl border-2 border-dashed border-muted-foreground/15 hover:border-primary/45 bg-muted/10 hover:bg-accent/40 transition-all cursor-pointer flex flex-col items-center justify-center h-full min-h-[280px] p-6 text-center">
                <div className="rounded-full bg-background border p-3 group-hover:scale-110 transition-transform shadow-soft">
                  <Plus className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
                <p className="font-semibold text-sm mt-4 group-hover:text-primary transition-colors">New Project</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-[180px]">Start a new design project and invite clients</p>
              </div>
            </Link>
          )}

          {projects.map((project) => {
            const client = project.clients;
            const versions: any[] = project.project_versions ?? [];
            const latest = versions.reduce<any>((best, v) =>
              !best || v.created_at > best.created_at ? v : best, null);
            const openCount = versions.reduce((n: number, v: any) =>
              n + (v.feedback?.filter((f: any) => f.status === "OPEN").length ?? 0), 0);

            const coverImage = project.cover_image || latest?.cover_image;

            return (
              <Link key={project.id} href={`/projects/${project.id}`} prefetch={false}>
                <div className="group rounded-2xl border bg-card hover:shadow-medium transition-all cursor-pointer overflow-hidden flex flex-col h-full">
                  {/* Cover strip */}
                  <div className="h-32 relative overflow-hidden bg-muted">
                    {coverImage ? (
                      <img src={coverImage} alt="" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className={cn("absolute inset-0 bg-gradient-to-br flex items-center justify-center text-white/90 font-bold text-lg tracking-wider", getProjectGradient(project.name))}>
                        {project.name.substring(0, 2).toUpperCase()}
                      </div>
                    )}
                    {/* Overlays */}
                    <div className="absolute inset-0 bg-gradient-to-t from-card/40 to-transparent" />
                    <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                      {latest && (
                        <span className="text-[10px] font-mono font-semibold bg-background/90 backdrop-blur-sm px-1.5 py-0.5 rounded border border-border/60 leading-none">
                          v{latest.version_number}
                        </span>
                      )}
                      <Badge className={cn(statusColors[project.status as keyof typeof statusColors], "text-[10px] font-medium shadow-sm border-0")}>
                        {project.status.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-4 flex flex-col gap-3 flex-1">
                    {/* Title + client */}
                    <div>
                      <h3 className="font-semibold text-sm leading-snug group-hover:text-primary transition-colors line-clamp-1">
                        {project.name}
                      </h3>
                      {client && (
                        <p className="text-xs text-muted-foreground mt-0.5">{client.name}</p>
                      )}
                      {project.description && (
                        <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                          {project.description}
                        </p>
                      )}
                    </div>

                    {/* Latest version pill */}
                    {latest && (
                      <div className="flex items-center gap-2 rounded-lg bg-muted/70 px-2.5 py-1.5">
                        <GitBranch className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="text-[11px] text-muted-foreground truncate flex-1">
                          {latest.version_name ?? `Version ${latest.version_number}`}
                        </span>
                        <span className="text-[10px] text-muted-foreground/70 shrink-0">
                          {latest.status.replace("_", " ")}
                        </span>
                      </div>
                    )}

                    {/* Footer */}
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-auto pt-1">
                      <span>{formatRelativeDate(project.updated_at)}</span>
                      {openCount > 0 && (
                        <span className="flex items-center gap-1 text-orange-500 font-medium">
                          <MessageSquare className="h-3 w-3" />{openCount} open
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
