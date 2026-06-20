import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Figma, Clock, History, MessageSquare, Paperclip } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { VersionActions } from "@/components/versions/version-actions";
import { VersionFeedbackContainer } from "@/components/versions/version-feedback-container";
import { VersionHistoryList } from "@/components/versions/version-history";
import { formatDate, formatRelativeDate, statusColors } from "@/lib/utils";

interface PageProps { params: Promise<{ id: string; versionId: string }> }

export async function generateMetadata({ params }: PageProps) {
  const { id, versionId } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("project_versions").select("version_number, version_name").eq("id", versionId).single();
  const version = data as any;
  return { title: `v${version?.version_number}${version?.version_name ? ` · ${version.version_name}` : ""}` };
}

export default async function VersionPage({ params }: PageProps) {
  const { id, versionId } = await params;
  const supabase = await createClient();

  const [versionRes, feedbackRes, historyRes, attachmentsRes] = await Promise.all([
    supabase.from("project_versions").select("*, projects(id, name, slug)").eq("id", versionId).is("deleted_at", null).single(),
    supabase.from("feedback").select("*, users!author_id(name, avatar), comments(id, content, created_at, users!author_id(name, avatar))").eq("version_id", versionId).is("deleted_at", null).order("created_at", { ascending: false }),
    supabase.from("version_history").select("*, users!changed_by_id(name, avatar)").eq("version_id", versionId).order("created_at", { ascending: false }).limit(20),
    supabase.from("attachments").select("*").eq("version_id", versionId).is("deleted_at", null),
  ]) as [any, any, any, any];

  if (!versionRes.data) notFound();
  const version = versionRes.data;
  const feedback = feedbackRes.data ?? [];
  const history = historyRes.data ?? [];
  const attachments = attachmentsRes.data ?? [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const project = (version as any).projects;

  const openFeedback = feedback.filter((f: any) => f.status === "OPEN").length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
        <Link href="/projects" className="hover:text-foreground transition-colors">Projects</Link>
        <span>/</span>
        <Link href={`/projects/${id}`} className="hover:text-foreground transition-colors">{project?.name}</Link>
        <span>/</span>
        <span className="text-foreground font-medium">v{version.version_number}</span>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-start gap-4 justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-semibold">
              v{version.version_number}
              {version.version_name && <span className="text-muted-foreground font-normal ml-2 text-xl">· {version.version_name}</span>}
            </h1>
            <Badge className={statusColors[version.status as keyof typeof statusColors]}>
              {version.status.replace("_", " ")}
            </Badge>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
            {version.release_date && <span className="flex items-center gap-1"><Clock className="h-3 w-3" />Release: {formatDate(version.release_date)}</span>}
            {version.approved_at && <span className="flex items-center gap-1 text-green-600">Approved {formatRelativeDate(version.approved_at)}</span>}
            <span>Updated {formatRelativeDate(version.updated_at)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {version.figma_url && (
            <Button variant="outline" size="sm" asChild>
              <a href={version.figma_url} target="_blank" rel="noopener noreferrer">
                <Figma className="h-4 w-4" />Figma
              </a>
            </Button>
          )}
          {version.live_url && (
            <Button variant="outline" size="sm" asChild>
              <a href={version.live_url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" />Live Preview
              </a>
            </Button>
          )}
          <VersionActions versionId={versionId} projectId={id} status={version.status} />
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="feedback">Feedback ({openFeedback} open)</TabsTrigger>
          <TabsTrigger value="history">History ({history.length})</TabsTrigger>
          <TabsTrigger value="files">Files ({attachments.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Cover Image */}
          {version.cover_image && (
            <div className="rounded-xl overflow-hidden border bg-muted max-h-96 shadow-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={version.cover_image} alt={`v${version.version_number} cover`} className="w-full object-cover" />
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-sm">Changelog</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {version.changelog || "No changelog added."}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">Designer Notes</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {version.designer_notes || "No internal notes."}
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="feedback">
          <VersionFeedbackContainer
            coverImage={version.cover_image}
            feedback={feedback}
            versionId={versionId}
            projectId={id}
          />
        </TabsContent>

        <TabsContent value="history">
          <VersionHistoryList history={history} versionId={versionId} projectId={id} />
        </TabsContent>

        <TabsContent value="files">
          <Card>
            <CardContent className="p-4">
              {attachments.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 gap-3">
                  <Paperclip className="h-6 w-6 text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground">No files attached</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {attachments.map((att: any) => (
                    <div key={att.id} className="flex items-center gap-3 rounded-lg border p-3">
                      <Paperclip className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{att.name}</p>
                        <p className="text-xs text-muted-foreground">{att.file_type} · {Math.round(att.file_size / 1024)} KB</p>
                      </div>
                      {att.public_url && (
                        <Button variant="ghost" size="sm" asChild>
                          <a href={att.public_url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
