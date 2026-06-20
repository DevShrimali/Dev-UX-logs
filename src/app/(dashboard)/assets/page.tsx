import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Paperclip, Download, Image, FileText, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatFileSize, formatRelativeDate } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Assets" };

function getFileIcon(type: string) {
  if (type.startsWith("image/")) return Image;
  if (type === "application/pdf") return FileText;
  if (type === "application/zip") return Archive;
  return Paperclip;
}

export default async function AssetsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("attachments")
    .select("*, projects(name, slug)")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(100);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const attachments = (data ?? []) as any[];

  const totalSize = attachments.reduce((acc, a) => acc + (a.file_size ?? 0), 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Assets</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {attachments.length} file{attachments.length !== 1 ? "s" : ""} · {formatFileSize(totalSize)} total
          </p>
        </div>
      </div>

      {attachments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-3">
            <Paperclip className="h-8 w-8 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">No assets uploaded yet</p>
            <p className="text-xs text-muted-foreground">Upload files from a version page</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {attachments.map((att) => {
            const Icon = getFileIcon(att.file_type);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const project = (att as any).projects;
            const isImage = att.file_type.startsWith("image/");

            return (
              <Card key={att.id} className="overflow-hidden group hover:shadow-medium transition-shadow">
                {isImage && att.public_url ? (
                  <div className="h-32 overflow-hidden bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={att.public_url} alt={att.name} className="h-full w-full object-cover" />
                  </div>
                ) : (
                  <div className="h-24 bg-muted flex items-center justify-center">
                    <Icon className="h-8 w-8 text-muted-foreground/60" />
                  </div>
                )}
                <CardContent className="p-3 space-y-2">
                  <p className="text-sm font-medium truncate">{att.name}</p>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="space-y-0.5">
                      <p className="text-xs text-muted-foreground">{formatFileSize(att.file_size)}</p>
                      {project && <p className="text-xs text-muted-foreground truncate">{project.name}</p>}
                    </div>
                    {att.public_url && (
                      <Button variant="ghost" size="icon-sm" asChild>
                        <a href={att.public_url} target="_blank" rel="noopener noreferrer" download={att.file_name}>
                          <Download className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{formatRelativeDate(att.created_at)}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
