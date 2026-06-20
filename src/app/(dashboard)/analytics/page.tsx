import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { BarChart2, FolderOpen, GitBranch, CheckCircle2, MessageSquare, TrendingUp } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const supabase = await createClient();

  const [projectsRes, versionsRes, feedbackRes] = await Promise.all([
    supabase.from("projects").select("id, status, created_at").is("deleted_at", null),
    supabase.from("project_versions").select("id, status, project_id").is("deleted_at", null),
    supabase.from("feedback").select("id, status, category").is("deleted_at", null),
  ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const projects = (projectsRes.data ?? []) as any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const versions = (versionsRes.data ?? []) as any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const feedback = (feedbackRes.data ?? []) as any[];

  const statusBreakdown = {
    DRAFT: projects.filter(p => p.status === "DRAFT").length,
    IN_PROGRESS: projects.filter(p => p.status === "IN_PROGRESS").length,
    REVIEW: projects.filter(p => p.status === "REVIEW").length,
    APPROVED: projects.filter(p => p.status === "APPROVED").length,
    DELIVERED: projects.filter(p => p.status === "DELIVERED").length,
    ARCHIVED: projects.filter(p => p.status === "ARCHIVED").length,
  };

  const versionStatusBreakdown = {
    DRAFT: versions.filter(v => v.status === "DRAFT").length,
    INTERNAL_REVIEW: versions.filter(v => v.status === "INTERNAL_REVIEW").length,
    CLIENT_REVIEW: versions.filter(v => v.status === "CLIENT_REVIEW").length,
    APPROVED: versions.filter(v => v.status === "APPROVED").length,
    RELEASED: versions.filter(v => v.status === "RELEASED").length,
  };

  const feedbackCategories = {
    DESIGN: feedback.filter(f => f.category === "DESIGN").length,
    UX: feedback.filter(f => f.category === "UX").length,
    CONTENT: feedback.filter(f => f.category === "CONTENT").length,
    DEVELOPMENT: feedback.filter(f => f.category === "DEVELOPMENT").length,
    BUSINESS: feedback.filter(f => f.category === "BUSINESS").length,
  };

  const resolvedFeedback = feedback.filter(f => f.status === "RESOLVED").length;
  const approvalRate = versions.length > 0
    ? Math.round(((versionStatusBreakdown.APPROVED + versionStatusBreakdown.RELEASED) / versions.length) * 100)
    : 0;

  const avgVersionsPerProject = projects.length > 0
    ? (versions.length / projects.length).toFixed(1)
    : "0";

  const statCards = [
    { label: "Total Projects", value: projects.length, icon: FolderOpen, color: "text-blue-500" },
    { label: "Total Versions", value: versions.length, icon: GitBranch, color: "text-purple-500" },
    { label: "Approval Rate", value: `${approvalRate}%`, icon: CheckCircle2, color: "text-green-500" },
    { label: "Total Feedback", value: feedback.length, icon: MessageSquare, color: "text-amber-500" },
    { label: "Resolved Feedback", value: resolvedFeedback, icon: TrendingUp, color: "text-emerald-500" },
    { label: "Avg Versions/Project", value: avgVersionsPerProject, icon: BarChart2, color: "text-indigo-500" },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <p className="text-sm text-muted-foreground mt-1">Overview of your design operations</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-3">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="transition-all duration-300 hover:-translate-y-1 hover:shadow-medium hover:border-primary/20 group">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="rounded-2xl p-2.5 bg-muted transition-transform duration-300 group-hover:scale-110">
                <Icon className={`h-6 w-6 ${color} shrink-0`} />
              </div>
              <div>
                <p className="text-3xl font-bold tracking-tight">{value}</p>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mt-0.5">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Project Status Breakdown */}
        <Card>
          <CardHeader><CardTitle className="text-base">Project Status</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {Object.entries(statusBreakdown).map(([status, count]) => (
              <div key={status} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{status.replace("_", " ")}</span>
                  <span className="font-medium">{count}</span>
                </div>
                <Progress value={projects.length > 0 ? (count / projects.length) * 100 : 0} className="h-1.5" />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Version Status */}
        <Card>
          <CardHeader><CardTitle className="text-base">Version Status</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {Object.entries(versionStatusBreakdown).map(([status, count]) => (
              <div key={status} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{status.replace("_", " ")}</span>
                  <span className="font-medium">{count}</span>
                </div>
                <Progress value={versions.length > 0 ? (count / versions.length) * 100 : 0} className="h-1.5" />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Feedback Categories */}
        <Card>
          <CardHeader><CardTitle className="text-base">Feedback by Category</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {Object.entries(feedbackCategories).map(([cat, count]) => (
              <div key={cat} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{cat}</span>
                  <span className="font-medium">{count}</span>
                </div>
                <Progress value={feedback.length > 0 ? (count / feedback.length) * 100 : 0} className="h-1.5" />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Resolution Rate */}
        <Card>
          <CardHeader><CardTitle className="text-base">Feedback Resolution</CardTitle></CardHeader>
          <CardContent className="flex flex-col items-center justify-center gap-4 py-6">
            <div className="relative h-32 w-32">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <circle cx="50" cy="50" r="40" fill="none" stroke="hsl(var(--muted))" strokeWidth="12" />
                <circle
                  cx="50" cy="50" r="40" fill="none"
                  stroke="hsl(var(--success))" strokeWidth="12"
                  strokeDasharray={`${feedback.length > 0 ? (resolvedFeedback / feedback.length) * 251.2 : 0} 251.2`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold">
                  {feedback.length > 0 ? Math.round((resolvedFeedback / feedback.length) * 100) : 0}%
                </span>
                <span className="text-xs text-muted-foreground">resolved</span>
              </div>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground">{resolvedFeedback} of {feedback.length} resolved</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
