import { notFound } from "next/navigation";
import Link from "next/link";
import {
  GitBranch, Activity, Settings, Plus, Clock, Tag, ArrowLeft,
  Share2, Globe, Lock, ExternalLink, MessageSquare
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProjectActions } from "@/components/projects/project-actions";
import { VersionCard } from "@/components/versions/version-card";
import { ActivityTimeline } from "@/components/shared/activity-timeline";
import { ShareToggle } from "@/components/projects/share-toggle";
import { formatDate, formatRelativeDate, statusColors, priorityColors } from "@/lib/utils";

interface PageProps { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("projects").select("name").eq("id", id).single();
  return { title: (data as any)?.name ?? "Project" };
}

export default async function ProjectPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const [projectRes, versionsRes, activitiesRes] = await Promise.all([
    supabase
      .from("projects")
      .select("*, clients(id, name, email, company), users!owner_id(id, name, avatar)")
      .eq("id", id)
      .is("deleted_at", null)
      .single(),
    supabase
      .from("project_versions")
      .select("*, feedback(id, status, section)")
      .eq("project_id", id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("activities")
      .select("*, users(name, avatar)")
      .eq("project_id", id)
      .order("created_at", { ascending: false })
      .limit(40),
  ]) as [any, any, any];

  if (!projectRes.data) notFound();
  const project = projectRes.data;
  const versions: any[] = versionsRes.data ?? [];
  const activities: any[] = activitiesRes.data ?? [];

  const client = project.clients;
  const owner = project.users;

  const latestVersion = versions[0];
  const openFeedback = versions.reduce((acc: number, v: any) =>
    acc + (v.feedback?.filter((f: any) => f.status === "OPEN").length ?? 0), 0);

  const shareUrl = project.share_token
    ? `${process.env.NEXT_PUBLIC_APP_URL}/share/${project.share_token}`
    : null;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/projects" className="hover:text-foreground transition-colors flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Projects
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium">{project.name}</span>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-start gap-4 justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-semibold">{project.name}</h1>
            <Badge className={statusColors[project.status as keyof typeof statusColors]}>
              {project.status.replace("_", " ")}
            </Badge>
            <span className={`text-xs font-semibold ${priorityColors[project.priority as keyof typeof priorityColors]}`}>
              ● {project.priority}
            </span>
            {project.is_public && (
              <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                <Globe className="h-3 w-3" /> Public
              </span>
            )}
          </div>
          {project.description && (
            <p className="text-sm text-muted-foreground max-w-2xl">{project.description}</p>
          )}
          <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
            {client && <span>Client: <span className="font-medium text-foreground">{client.name}</span></span>}
            {owner && <span>Owner: <span className="font-medium text-foreground">{owner.name}</span></span>}
            {project.delivery_date && (
              <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> Due {formatDate(project.delivery_date)}</span>
            )}
            <span>Updated {formatRelativeDate(project.updated_at)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <ShareToggle
            projectId={id}
            isPublic={project.is_public ?? false}
            shareToken={project.share_token}
            shareUrl={shareUrl}
          />
          <Button asChild size="sm" variant="outline">
            <Link href={`/projects/${id}/versions/new`}><Plus className="h-4 w-4" />New Version</Link>
          </Button>
          <ProjectActions projectId={id} projectName={project.name} status={project.status} />
        </div>
      </div>

      {/* Tags */}
      {project.tags?.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <Tag className="h-3.5 w-3.5 text-muted-foreground" />
          {project.tags.map((tag: string) => (
            <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
          ))}
        </div>
      )}

      {/* Tabs */}
      <Tabs defaultValue="versions" className="space-y-4">
        <TabsList>
          <TabsTrigger value="versions">
            Versions {versions.length > 0 && <span className="ml-1.5 text-xs text-muted-foreground">{versions.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="timeline">
            Timeline {activities.length > 0 && <span className="ml-1.5 text-xs text-muted-foreground">{activities.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="details">Details</TabsTrigger>
        </TabsList>

        {/* Versions tab — latest version is highlighted */}
        <TabsContent value="versions" className="space-y-4">
          {versions.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 gap-3">
                <GitBranch className="h-8 w-8 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">No versions yet</p>
                <Button asChild size="sm">
                  <Link href={`/projects/${id}/versions/new`}>Add first version</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {versions.map((version: any, idx: number) => {
                const vOpenFeedback = version.feedback?.filter((f: any) => f.status === "OPEN").length ?? 0;
                return (
                  <div key={version.id} className="relative">
                    {idx === 0 && (
                      <span className="absolute -top-2 left-4 text-[10px] font-semibold uppercase tracking-widest text-primary bg-background px-1.5 z-10">
                        Latest
                      </span>
                    )}
                    <Card className={idx === 0 ? "border-primary/30 shadow-soft" : ""}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Link
                                href={`/projects/${id}/versions/${version.id}`}
                                prefetch={false}
                                className="font-medium text-sm hover:text-primary transition-colors"
                              >
                                {version.version_name ?? `Version ${version.version_number}`}
                              </Link>
                              <span className="text-xs font-mono text-muted-foreground">v{version.version_number}</span>
                              <Badge variant="outline" className="text-xs">{version.status.replace("_", " ")}</Badge>
                            </div>
                            {version.changelog && (
                              <p className="text-xs text-muted-foreground line-clamp-2">{version.changelog}</p>
                            )}
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                              <span>{formatRelativeDate(version.created_at)}</span>
                              {vOpenFeedback > 0 && (
                                <span className="flex items-center gap-1 text-orange-500 font-medium">
                                  <MessageSquare className="h-3 w-3" /> {vOpenFeedback} open
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {version.figma_url && (
                              <a href={version.figma_url} target="_blank" rel="noopener noreferrer">
                                <Button variant="ghost" size="icon-sm">
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </Button>
                              </a>
                            )}
                            <Button asChild variant="outline" size="sm">
                              <Link href={`/projects/${id}/versions/${version.id}`} prefetch={false}>Open</Link>
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* Timeline tab */}
        <TabsContent value="timeline">
          <ActivityTimeline activities={activities} />
        </TabsContent>

        {/* Details tab */}
        <TabsContent value="details">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-sm">Brief</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{project.brief || "No brief added."}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">Goals</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{project.goals || "No goals defined."}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">Requirements</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{project.requirements || "No requirements listed."}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">Dates</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                {[
                  ["Start", project.start_date],
                  ["End", project.end_date],
                  ["Delivery", project.delivery_date],
                ].map(([label, date]) => (
                  <div key={label as string} className="flex justify-between">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="font-medium">{date ? formatDate(date as string) : "—"}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
