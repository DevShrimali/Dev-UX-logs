"use client";

import { useTransition } from "react";
import { History, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { restoreVersion } from "@/lib/actions/versions";
import { formatRelativeDate, getInitials } from "@/lib/utils";
import { toast } from "@/lib/hooks/use-toast";

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  history: any[];
  versionId: string;
  projectId: string;
}

export function VersionHistoryList({ history, versionId, projectId }: Props) {
  const [pending, startTransition] = useTransition();

  const handleRestore = (historyId: string) => {
    startTransition(async () => {
      const result = await restoreVersion(projectId, versionId, historyId);
      if (result.error) toast({ title: "Error", description: result.error, variant: "destructive" });
      else toast({ title: "Version restored to this snapshot" });
    });
  };

  if (history.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-10 gap-2">
          <History className="h-6 w-6 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">No history yet — edits will appear here</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {history.map((entry, idx) => {
        const user = entry.users;
        const snapshot = entry.snapshot as Record<string, unknown>;
        const changedFields = entry.changed_fields as string[];
        return (
          <Card key={entry.id}>
            <CardContent className="p-4 flex items-start gap-4">
              <Avatar className="h-7 w-7 shrink-0">
                <AvatarImage src={user?.avatar} />
                <AvatarFallback className="text-[10px]">{getInitials(user?.name ?? "U")}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium">{user?.name ?? "Someone"}</span>
                  <span className="text-xs text-muted-foreground">edited this version</span>
                  <span className="text-xs text-muted-foreground">{formatRelativeDate(entry.created_at)}</span>
                  {idx === 0 && <Badge variant="secondary" className="text-xs">Latest save</Badge>}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {changedFields.map(field => (
                    <Badge key={field} variant="outline" className="text-xs capitalize">{field.replace("_", " ")}</Badge>
                  ))}
                </div>
                {!!snapshot.changelog && (
                  <p className="text-xs text-muted-foreground line-clamp-2 font-mono">
                    &ldquo;{String(snapshot.changelog).slice(0, 120)}&rdquo;
                  </p>
                )}
              </div>
              <Button variant="ghost" size="sm" className="shrink-0 text-xs gap-1.5" onClick={() => handleRestore(entry.id)} disabled={pending}>
                <RotateCcw className="h-3.5 w-3.5" />Restore
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
