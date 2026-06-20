"use client";

import Link from "next/link";
import { ExternalLink, Figma, MessageSquare, MoreHorizontal, Pencil, Trash2, GitBranch } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { statusColors } from "@/lib/utils";
import { formatRelativeDate } from "@/lib/utils";

interface VersionCardProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  version: any;
  projectId: string;
}

export function VersionCard({ version, projectId }: VersionCardProps) {
  const openFeedback = version.feedback?.filter((f: { status: string }) => f.status === "OPEN").length ?? 0;

  return (
    <Card className="group hover:shadow-medium transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          {/* Cover */}
          <div className="h-16 w-24 rounded-lg bg-gradient-to-br from-muted to-muted/50 overflow-hidden shrink-0 border">
            {version.cover_image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={version.cover_image} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full flex items-center justify-center">
                <GitBranch className="h-5 w-5 text-muted-foreground/50" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                href={`/projects/${projectId}/versions/${version.id}`}
                className="font-medium text-sm hover:text-primary transition-colors"
              >
                v{version.version_number}
                {version.version_name && <span className="text-muted-foreground font-normal"> · {version.version_name}</span>}
              </Link>
              <Badge className={statusColors[version.status as keyof typeof statusColors]}>
                {version.status.replace("_", " ")}
              </Badge>
            </div>

            {version.changelog && (
              <p className="text-xs text-muted-foreground line-clamp-2">{version.changelog}</p>
            )}

            <div className="flex items-center gap-3 flex-wrap text-xs text-muted-foreground">
              {version.figma_url && (
                <a href={version.figma_url} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1 hover:text-foreground transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Figma className="h-3 w-3" /> Figma
                </a>
              )}
              {version.live_url && (
                <a href={version.live_url} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1 hover:text-foreground transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <ExternalLink className="h-3 w-3" /> Live Preview
                </a>
              )}
              {openFeedback > 0 && (
                <span className="flex items-center gap-1 text-amber-600">
                  <MessageSquare className="h-3 w-3" /> {openFeedback} open
                </span>
              )}
              <span>{formatRelativeDate(version.created_at)}</span>
            </div>
          </div>

          {/* Actions */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem asChild>
                <Link href={`/projects/${projectId}/versions/${version.id}`}>View</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/projects/${projectId}/versions/${version.id}/edit`}>
                  <Pencil className="h-4 w-4" />Edit
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive focus:text-destructive">
                <Trash2 className="h-4 w-4" />Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}
