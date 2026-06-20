import Link from "next/link";
import {
  FolderOpen, GitBranch, MessageSquare, CheckCircle2,
  TrendingUp, ArrowRight, Plus, Activity
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatRelativeDate, getInitials, statusColors } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Dashboard" };

async function getDashboardData() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [projectsRes, versionsRes, feedbackRes, activitiesRes] = await Promise.all([
    supabase.from("projects").select("id, name, status, updated_at, cover_image, project_versions(id, cover_image, created_at)").is("deleted_at", null).order("updated_at", { ascending: false }).limit(8),
    supabase.from("project_versions").select("id, status").is("deleted_at", null).limit(50),
    supabase.from("feedback").select("id, content, status, created_at").is("deleted_at", null).eq("status", "OPEN").limit(6),
    supabase.from("activities").select("id, type, created_at, project_id, version_id, users(name, avatar), projects(id, name)").order("created_at", { ascending: false }).limit(10),
  ]);

  const projects = (projectsRes.data ?? []) as any[];
  const versions = (versionsRes.data ?? []) as any[];
  const openFeedback = (feedbackRes.data ?? []) as any[];
  const activities = (activitiesRes.data ?? []) as any[];

  const active = projects.filter(p => p.status === "IN_PROGRESS").length;
  const approved = versions.filter(v => v.status === "APPROVED" || v.status === "RELEASED").length;

  return {
    projects, openFeedback, activities,
    stats: {
      total: projects.length,
      active,
      versions: versions.length,
      feedback: openFeedback.length,
      approvalRate: versions.length > 0 ? Math.round((approved / versions.length) * 100) : 0,
    },
  };
}

const PROJECT_GRADIENTS = [
  "from-blue-600 to-indigo-700",
  "from-violet-600 to-purple-800",
  "from-emerald-500 to-teal-700",
  "from-rose-500 to-pink-600",
  "from-amber-500 to-orange-600",
  "from-cyan-500 to-blue-700",
  "from-fuchsia-600 to-pink-700",
];

function getProjectGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PROJECT_GRADIENTS[Math.abs(hash) % PROJECT_GRADIENTS.length];
}

const activityLabels: Record<string, string> = {
  PROJECT_CREATED: "created a project",
  PROJECT_UPDATED: "updated project details",
  PROJECT_ARCHIVED: "archived a project",
  VERSION_CREATED: "added a new version",
  VERSION_UPDATED: "updated a version",
  VERSION_APPROVED: "approved a version",
  VERSION_RELEASED: "released a version",
  FEEDBACK_ADDED: "left feedback",
  FEEDBACK_RESOLVED: "resolved feedback",
  FILE_UPLOADED: "uploaded a file",
  STATUS_CHANGED: "changed status",
  COMMENT_ADDED: "replied to feedback",
};

export default async function DashboardPage() {
  const data = await getDashboardData();
  if (!data) return null;
  const { projects, activities, openFeedback, stats } = data;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">What's happening across your projects.</p>
        </div>
        <Button asChild size="sm">
          <Link href="/projects/new"><Plus className="h-3.5 w-3.5" />New Project</Link>
        </Button>
      </div>

      {/* Stat row — number-first, no loud colors */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Projects",      value: stats.total,        sub: `${stats.active} active`,          icon: FolderOpen,    href: "/projects" },
          { label: "Versions",      value: stats.versions,     sub: `${stats.approvalRate}% approved`, icon: GitBranch,     href: "/projects" },
          { label: "Open Feedback", value: stats.feedback,     sub: "awaiting review",                 icon: MessageSquare, href: "/projects" },
          { label: "Active",        value: stats.active,       sub: "in progress",                     icon: TrendingUp,    href: "/projects" },
        ].map(({ label, value, sub, icon: Icon, href }) => (
          <Link key={label} href={href} prefetch={false}>
            <Card className="hover:shadow-soft transition-shadow cursor-pointer group">
              <CardContent className="p-4 flex items-start justify-between gap-2">
                <div>
                  <p className="text-2xl font-bold tabular-nums">{value}</p>
                  <p className="text-xs font-medium text-foreground mt-0.5">{label}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p>
                </div>
                <div className="rounded-lg bg-muted p-2 shrink-0 group-hover:bg-accent transition-colors">
                  <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Recent projects — 3 cols */}
        <div className="lg:col-span-3 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recent Projects</h2>
            <Button variant="ghost" size="sm" asChild className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1 px-2">
              <Link href="/projects">All <ArrowRight className="h-3 w-3" /></Link>
            </Button>
          </div>

          {projects.length === 0 ? (
            <div className="rounded-xl border border-dashed p-10 text-center">
              <FolderOpen className="h-7 w-7 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-sm font-medium">No projects yet</p>
              <p className="text-xs text-muted-foreground mt-1">Create one to get started.</p>
              <Button asChild size="sm" className="mt-4">
                <Link href="/projects/new">New Project</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-0.5">
              {projects.map((project) => {
                const versions: any[] = project.project_versions ?? [];
                const latest = versions.reduce<any>((best, v) =>
                  !best || v.created_at > best.created_at ? v : best, null);
                const coverImage = project.cover_image || latest?.cover_image;

                return (
                  <Link key={project.id} href={`/projects/${project.id}`} prefetch={false}>
                    <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-accent/60 transition-colors group cursor-pointer">
                      <div className="h-8 w-8 rounded-lg shrink-0 flex items-center justify-center overflow-hidden shadow-sm">
                        {coverImage ? (
                          <img src={coverImage} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className={`h-full w-full bg-gradient-to-br flex items-center justify-center text-[10px] font-bold text-white ${getProjectGradient(project.name)}`}>
                            {project.name.substring(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-none truncate group-hover:text-primary transition-colors">
                          {project.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-1 leading-none">
                          {formatRelativeDate(project.updated_at)}
                          {" · "}{versions.length} version{versions.length !== 1 ? "s" : ""}
                        </p>
                      </div>
                      <Badge className={`${statusColors[project.status as keyof typeof statusColors]} shrink-0 text-[10px] font-medium`}>
                        {project.status.replace("_", " ")}
                      </Badge>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Right column — 2 cols */}
        <div className="lg:col-span-2 space-y-6">
          {/* Open feedback */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Open Feedback</h2>
            {openFeedback.length === 0 ? (
              <div className="rounded-xl border border-dashed p-6 flex flex-col items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                <p className="text-xs text-muted-foreground">All resolved</p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {openFeedback.map((fb) => (
                  <div key={fb.id} className="rounded-lg bg-orange-50/80 border border-orange-100 px-3 py-2.5">
                    <p className="text-xs text-foreground line-clamp-2 leading-relaxed">{fb.content}</p>
                    <p className="text-[11px] text-orange-400/80 mt-1">{formatRelativeDate(fb.created_at)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Activity */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-muted-foreground" />
              Activity
            </h2>
            {activities.length === 0 ? (
              <p className="text-xs text-muted-foreground">No activity yet.</p>
            ) : (
              <div className="space-y-2.5">
                {activities.map((activity) => {
                  const user = (activity as any).users;
                  const project = (activity as any).projects;
                  
                  const link = activity.version_id 
                    ? `/projects/${activity.project_id}/versions/${activity.version_id}`
                    : activity.project_id
                      ? `/projects/${activity.project_id}`
                      : "#";

                  return (
                    <Link
                      key={activity.id}
                      href={link}
                      prefetch={false}
                      className="flex items-start gap-2.5 group cursor-pointer block p-1.5 rounded-md hover:bg-muted/40 transition-colors"
                    >
                      <Avatar className="h-5 w-5 shrink-0 mt-0.5">
                        <AvatarImage src={user?.avatar} />
                        <AvatarFallback className="text-[9px] font-semibold bg-secondary">{getInitials(user?.name ?? "?")}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-muted-foreground leading-relaxed group-hover:text-foreground transition-colors">
                          <span className="font-semibold text-foreground group-hover:underline">{user?.name ?? "Someone"}</span>
                          {" "}{activityLabels[activity.type] ?? activity.type.toLowerCase().replace(/_/g, " ")}
                          {project && (
                            <span className="font-medium text-foreground">
                              {" · "}{project.name}
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] text-muted-foreground/60 mt-0.5">{formatRelativeDate(activity.created_at)}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
