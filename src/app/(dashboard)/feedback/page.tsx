import Link from "next/link";
import { MessageSquare, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { UrlSelectFilter } from "@/components/shared/url-filter";
import { formatRelativeDate, getInitials } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Feedback" };

const categoryColors: Record<string, string> = {
  DESIGN: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  UX: "bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
  CONTENT: "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
  DEVELOPMENT: "bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  BUSINESS: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
};

interface PageProps {
  searchParams: Promise<{ status?: string; category?: string }>;
}

export default async function FeedbackPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("feedback")
    .select("*, users!author_id(name, avatar), project_versions(version_number, project_id, projects(name, slug))")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (params.status && params.status !== "ALL") query = query.eq("status", params.status);
  if (params.category && params.category !== "ALL") query = query.eq("category", params.category);

  const { data } = await query.limit(50);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const feedback = (data ?? []) as any[];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Feedback</h1>
          <p className="text-sm text-muted-foreground mt-1">{feedback.length} item{feedback.length !== 1 ? "s" : ""}</p>
        </div>
        <div className="flex gap-2">
          <UrlSelectFilter
            paramName="status"
            defaultValue="OPEN"
            placeholder="Status"
            options={[
              { value: "ALL", label: "All Statuses" },
              { value: "OPEN", label: "Open" },
              { value: "IN_PROGRESS", label: "In Progress" },
              { value: "RESOLVED", label: "Resolved" },
              { value: "WONT_FIX", label: "Wont Fix" },
            ]}
          />
          <UrlSelectFilter
            paramName="category"
            defaultValue="ALL"
            placeholder="Category"
            options={[
              { value: "ALL", label: "All Categories" },
              { value: "DESIGN", label: "Design" },
              { value: "UX", label: "UX" },
              { value: "CONTENT", label: "Content" },
              { value: "DEVELOPMENT", label: "Development" },
              { value: "BUSINESS", label: "Business" },
            ]}
          />
        </div>
      </div>

      {feedback.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-3">
            <CheckCircle2 className="h-8 w-8 text-green-500/70" />
            <p className="text-muted-foreground text-sm">No feedback found for the selected filters</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {feedback.map((fb) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const author = (fb as any).users;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const version = (fb as any).project_versions;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const project = version?.projects;

            return (
              <Card key={fb.id} className={`${fb.status === "RESOLVED" ? "opacity-60" : ""}`}>
                <CardContent className="p-4 flex items-start gap-3">
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarImage src={author?.avatar} />
                    <AvatarFallback className="text-xs">{getInitials(author?.name ?? "U")}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium">{author?.name ?? "Someone"}</span>
                      <Badge className={categoryColors[fb.category]}>{fb.category}</Badge>
                      <Badge variant={fb.status === "RESOLVED" ? "success" : fb.status === "OPEN" ? "warning" : "secondary"}>
                        {fb.status.replace("_", " ")}
                      </Badge>
                      {project && (
                        <Link href={`/projects/${project.id ?? version?.project_id}`} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                          {project.name}
                        </Link>
                      )}
                      {version && <span className="text-xs text-muted-foreground">v{version.version_number}</span>}
                    </div>
                    <p className="text-sm">{fb.content}</p>
                    <p className="text-xs text-muted-foreground">{formatRelativeDate(fb.created_at)}</p>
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
