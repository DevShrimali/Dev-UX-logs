import Link from "next/link";
import { GitBranch, ExternalLink, Figma } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { UrlSelectFilter } from "@/components/shared/url-filter";
import { formatRelativeDate, statusColors } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Versions" };

interface PageProps { searchParams: Promise<{ status?: string }> }

export default async function VersionsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("project_versions")
    .select("*, projects(id, name, slug)")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (params.status && params.status !== "ALL") query = query.eq("status", params.status);

  const { data } = await query.limit(50);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const versions = (data ?? []) as any[];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Versions</h1>
          <p className="text-sm text-muted-foreground mt-1">{versions.length} version{versions.length !== 1 ? "s" : ""} across all projects</p>
        </div>
        <UrlSelectFilter
          paramName="status"
          defaultValue="ALL"
          placeholder="Filter by status"
          options={[
            { value: "ALL", label: "All Statuses" },
            { value: "DRAFT", label: "Draft" },
            { value: "INTERNAL_REVIEW", label: "Internal Review" },
            { value: "CLIENT_REVIEW", label: "Client Review" },
            { value: "APPROVED", label: "Approved" },
            { value: "RELEASED", label: "Released" },
          ]}
        />
      </div>

      {versions.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-3">
            <GitBranch className="h-8 w-8 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">No versions found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {versions.map((version) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const project = (version as any).projects;
            return (
              <Card key={version.id} className="hover:shadow-medium transition-shadow">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="h-12 w-16 rounded-lg bg-muted overflow-hidden shrink-0 border flex items-center justify-center">
                    {version.cover_image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={version.cover_image} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <GitBranch className="h-4 w-4 text-muted-foreground/50" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/projects/${project?.id}/versions/${version.id}`}
                        className="text-sm font-medium hover:text-primary transition-colors"
                      >
                        v{version.version_number}
                        {version.version_name && <span className="text-muted-foreground font-normal"> · {version.version_name}</span>}
                      </Link>
                      <Badge className={statusColors[version.status as keyof typeof statusColors]}>
                        {version.status.replace("_", " ")}
                      </Badge>
                    </div>
                    {project && (
                      <Link href={`/projects/${project.id}`} className="text-xs text-muted-foreground hover:text-foreground transition-colors mt-0.5 block">
                        {project.name}
                      </Link>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {version.figma_url && (
                      <a href={version.figma_url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors">
                        <Figma className="h-4 w-4" />
                      </a>
                    )}
                    {version.live_url && (
                      <a href={version.live_url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors">
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                    <span className="text-xs text-muted-foreground">{formatRelativeDate(version.created_at)}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
