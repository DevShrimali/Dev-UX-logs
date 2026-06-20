import { notFound } from "next/navigation";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { formatDate, formatRelativeDate, statusColors, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Clock, Tag, Globe, ExternalLink, GitBranch,
  MessageSquare, CheckCircle2, Circle, AlertCircle,
} from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const revalidate = 60;

interface PageProps { params: Promise<{ token: string }> }

async function getPublicProject(token: string) {
  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { data: project } = await supabase
    .from("projects")
    .select(`
      id, name, description, brief, goals, requirements,
      status, priority, cover_image, tags,
      start_date, end_date, delivery_date, updated_at,
      clients(name, company),
      users!owner_id(name, avatar),
      project_versions(
        id, version_number, version_name, status, changelog, designer_notes,
        figma_url, live_url, approved_at, created_at, cover_image,
        feedback(id, content, category, status, section, created_at,
          users!author_id(name)
        )
      ),
      activities(
        id, type, metadata, created_at,
        users(name, avatar)
      )
    `)
    .eq("share_token", token)
    .eq("is_public", true)
    .is("deleted_at", null)
    .single();

  return project as any;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params;
  const project = await getPublicProject(token);
  if (!project) return { title: "Not Found" };
  return {
    title: `${project.name} — Shared Project`,
    description: project.description ?? "Design project shared via DesignVault",
  };
}

const feedbackStatusIcon: Record<string, React.ReactNode> = {
  OPEN: <Circle className="h-3.5 w-3.5 text-orange-400" />,
  IN_PROGRESS: <AlertCircle className="h-3.5 w-3.5 text-blue-400" />,
  RESOLVED: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />,
  WONT_FIX: <Circle className="h-3.5 w-3.5 text-zinc-300" />,
};

const activityLabels: Record<string, string> = {
  PROJECT_CREATED: "created this project",
  PROJECT_UPDATED: "updated project details",
  PROJECT_ARCHIVED: "archived the project",
  VERSION_CREATED: "added a new version",
  VERSION_UPDATED: "updated a version",
  VERSION_APPROVED: "approved a version",
  VERSION_RELEASED: "released a version",
  FEEDBACK_ADDED: "left feedback",
  FEEDBACK_RESOLVED: "resolved feedback",
  FILE_UPLOADED: "uploaded a file",
  COMMENT_ADDED: "replied to feedback",
  STATUS_CHANGED: "changed the status",
  CLIENT_INVITED: "invited a client",
  MEMBER_ADDED: "added a team member",
};

export default async function SharePage({ params }: PageProps) {
  const { token } = await params;
  const project = await getPublicProject(token);
  if (!project) notFound();

  const versions: any[] = (project.project_versions ?? []).sort(
    (a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const activities: any[] = (project.activities ?? []).sort(
    (a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return (
    <div className="min-h-screen bg-zinc-50">
      {/* Top bar */}
      <header className="border-b bg-white sticky top-0 z-10">
        <div className="mx-auto max-w-4xl px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-md bg-zinc-900 flex items-center justify-center">
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                <rect x="1" y="1" width="5" height="5" rx="1" fill="white"/>
                <rect x="8" y="1" width="5" height="5" rx="1" fill="white" opacity=".6"/>
                <rect x="1" y="8" width="5" height="5" rx="1" fill="white" opacity=".6"/>
                <rect x="8" y="8" width="5" height="5" rx="1" fill="white" opacity=".3"/>
              </svg>
            </div>
            <span className="text-sm font-semibold text-zinc-700">DesignVault</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Globe className="h-3.5 w-3.5" />
            Public view — read only
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10 space-y-10">
        {/* Project hero */}
        <div className="space-y-3">
          {(() => {
            const latestVersion = versions[0];
            const coverImage = project.cover_image || latestVersion?.cover_image;
            
            // Deterministic gradient helper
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

            return coverImage ? (
              <div className="h-48 rounded-2xl overflow-hidden bg-zinc-200 border">
                <img src={coverImage} alt="" className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className={cn("h-48 rounded-2xl overflow-hidden bg-gradient-to-br flex items-center justify-center text-white font-bold text-3xl tracking-wider shadow-sm border", getProjectGradient(project.name))}>
                {project.name.substring(0, 2).toUpperCase()}
              </div>
            );
          })()}
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-zinc-900">{project.name}</h1>
                <Badge className={statusColors[project.status as keyof typeof statusColors]}>
                  {project.status.replace("_", " ")}
                </Badge>
              </div>
              {project.description && (
                <p className="text-sm text-zinc-500 max-w-xl">{project.description}</p>
              )}
              <div className="flex items-center gap-4 text-xs text-zinc-400 flex-wrap">
                {project.clients?.name && (
                  <span>Client: <span className="font-medium text-zinc-600">{project.clients.name}</span></span>
                )}
                {project.users?.name && (
                  <span>Designer: <span className="font-medium text-zinc-600">{project.users.name}</span></span>
                )}
                {project.delivery_date && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" /> Due {formatDate(project.delivery_date)}
                  </span>
                )}
              </div>
            </div>
          </div>
          {project.tags?.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <Tag className="h-3.5 w-3.5 text-zinc-400" />
              {project.tags.map((t: string) => (
                <span key={t} className="text-xs rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-zinc-500">{t}</span>
              ))}
            </div>
          )}
        </div>

        {/* Versions */}
        <section>
          <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-widest mb-4 flex items-center gap-2">
            <GitBranch className="h-3.5 w-3.5" /> Versions
          </h2>
          <div className="space-y-6">
            {versions.length === 0 ? (
              <p className="text-sm text-zinc-400">No versions added yet.</p>
            ) : versions.map((version: any, idx: number) => {
              const allFeedback: any[] = version.feedback ?? [];
              const sections = [...new Set(allFeedback.map((f: any) => f.section ?? "General"))];

              return (
                <Card key={version.id} className={`overflow-hidden ${idx === 0 ? "border-zinc-300 shadow-sm" : "border-zinc-100"}`}>
                  <CardHeader className="pb-3 flex flex-row items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        {idx === 0 && (
                          <span className="text-[10px] font-bold uppercase tracking-widest text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">Latest</span>
                        )}
                        <h3 className="text-base font-semibold text-zinc-900">
                          {version.version_name ?? `Version ${version.version_number}`}
                        </h3>
                        <span className="text-xs font-mono text-zinc-400">v{version.version_number}</span>
                        <Badge variant="outline" className="text-xs">{version.status.replace("_", " ")}</Badge>
                      </div>
                      <p className="text-xs text-zinc-400">{formatRelativeDate(version.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {version.figma_url && (
                        <a href={version.figma_url} target="_blank" rel="noopener noreferrer"
                          className="text-xs flex items-center gap-1 border rounded-md px-2.5 py-1 text-zinc-500 hover:text-zinc-900 hover:border-zinc-400 transition-colors">
                          <ExternalLink className="h-3 w-3" /> Figma
                        </a>
                      )}
                      {version.live_url && (
                        <a href={version.live_url} target="_blank" rel="noopener noreferrer"
                          className="text-xs flex items-center gap-1 border rounded-md px-2.5 py-1 text-zinc-500 hover:text-zinc-900 hover:border-zinc-400 transition-colors">
                          <ExternalLink className="h-3 w-3" /> Live
                        </a>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {version.changelog && (
                      <div>
                        <p className="text-xs font-medium text-zinc-400 mb-1">Changelog</p>
                        <p className="text-sm text-zinc-600 whitespace-pre-wrap">{version.changelog}</p>
                      </div>
                    )}
                    {version.designer_notes && (
                      <div className="rounded-xl bg-zinc-50 border border-zinc-100 px-4 py-3">
                        <p className="text-xs font-medium text-zinc-400 mb-1">Designer notes</p>
                        <p className="text-sm text-zinc-600">{version.designer_notes}</p>
                      </div>
                    )}

                    {/* Feedback by section */}
                    {allFeedback.length > 0 && (
                      <div className="border-t pt-4 space-y-4">
                        <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                          <MessageSquare className="h-3.5 w-3.5" /> Feedback
                        </p>
                        {sections.map((section) => {
                          const sectionFeedback = allFeedback.filter(
                            (f: any) => (f.section ?? "General") === section
                          );
                          return (
                            <div key={section}>
                              <p className="text-xs font-medium text-zinc-500 mb-2">{section}</p>
                              <div className="space-y-2">
                                {sectionFeedback.map((fb: any) => (
                                  <div key={fb.id} className="flex gap-2.5 rounded-xl bg-zinc-50 border border-zinc-100 p-3">
                                    <div className="mt-0.5 shrink-0">{feedbackStatusIcon[fb.status]}</div>
                                    <div className="space-y-0.5 min-w-0">
                                      <p className="text-sm text-zinc-700">{fb.content}</p>
                                      <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                                        <span>{fb.users?.name}</span>
                                        <span>·</span>
                                        <span className="capitalize">{fb.category.toLowerCase()}</span>
                                        <span>·</span>
                                        <span>{formatRelativeDate(fb.created_at)}</span>
                                        <span className={`ml-auto font-medium ${
                                          fb.status === "RESOLVED" ? "text-emerald-500"
                                          : fb.status === "OPEN" ? "text-orange-400"
                                          : "text-blue-400"
                                        }`}>
                                          {fb.status.replace("_", " ")}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Project details */}
        {(project.brief || project.goals || project.requirements) && (
          <section>
            <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-widest mb-4">Project Details</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {project.brief && (
                <Card className="border-zinc-100">
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-700">Brief</CardTitle></CardHeader>
                  <CardContent><p className="text-sm text-zinc-500 whitespace-pre-wrap">{project.brief}</p></CardContent>
                </Card>
              )}
              {project.goals && (
                <Card className="border-zinc-100">
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-700">Goals</CardTitle></CardHeader>
                  <CardContent><p className="text-sm text-zinc-500 whitespace-pre-wrap">{project.goals}</p></CardContent>
                </Card>
              )}
              {project.requirements && (
                <Card className="border-zinc-100 md:col-span-2">
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-700">Requirements</CardTitle></CardHeader>
                  <CardContent><p className="text-sm text-zinc-500 whitespace-pre-wrap">{project.requirements}</p></CardContent>
                </Card>
              )}
            </div>
          </section>
        )}

        {/* Timeline */}
        {activities.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-widest mb-4">Timeline</h2>
            <div className="relative space-y-0">
              {activities.map((activity: any, idx: number) => (
                <div key={activity.id} className="flex gap-4 group">
                  <div className="flex flex-col items-center">
                    <div className="h-2 w-2 rounded-full bg-zinc-300 mt-1.5 shrink-0 group-first:bg-zinc-600" />
                    {idx < activities.length - 1 && <div className="w-px flex-1 bg-zinc-100 my-1" />}
                  </div>
                  <div className="pb-5 min-w-0">
                    <p className="text-sm text-zinc-700">
                      <span className="font-medium">{activity.users?.name}</span>{" "}
                      {activityLabels[activity.type] ?? activity.type.toLowerCase().replace(/_/g, " ")}
                    </p>
                    <p className="text-xs text-zinc-400 mt-0.5">{formatRelativeDate(activity.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t mt-16 py-8">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <p className="text-xs text-zinc-400">
            Shared via{" "}
            <Link href="/login" className="font-medium text-zinc-600 hover:text-zinc-900">DesignVault</Link>
            {" "}· Read-only view
          </p>
        </div>
      </footer>
    </div>
  );
}
