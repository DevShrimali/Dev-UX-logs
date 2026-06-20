"use client";

import { useState, useTransition } from "react";
import { MessageSquare, CheckCircle2, Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { createFeedback, updateFeedback } from "@/lib/actions/feedback";
import { formatRelativeDate, getInitials } from "@/lib/utils";
import { toast } from "@/lib/hooks/use-toast";

const categoryColors: Record<string, string> = {
  DESIGN: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  UX: "bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
  CONTENT: "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
  DEVELOPMENT: "bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  BUSINESS: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
};

interface Props {
  projectId: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  versions: any[];
}

export function FeedbackList({ projectId, versions }: Props) {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedVersionId, setSelectedVersionId] = useState(versions[0]?.id ?? "");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("DESIGN");
  const [pending, startTransition] = useTransition();

  // Collect all feedback from all versions
  const allFeedback = versions.flatMap((v) =>
    (v.feedback ?? []).map((f: { id: string; status: string; content: string; category: string; created_at: string; author?: { name?: string; avatar?: string } }) => ({
      ...f,
      versionId: v.id,
      versionNumber: v.version_number,
    }))
  );

  const handleAddFeedback = () => {
    if (!content.trim() || !selectedVersionId) return;
    startTransition(async () => {
      const result = await createFeedback(selectedVersionId, projectId, { content, category });
      if (result.error) toast({ title: "Error", description: result.error, variant: "destructive" });
      else {
        toast({ title: "Feedback added" });
        setShowAddDialog(false);
        setContent("");
      }
    });
  };

  const handleResolve = (feedbackId: string, versionId: string) => {
    startTransition(async () => {
      await updateFeedback(feedbackId, projectId, versionId, { status: "RESOLVED" });
      toast({ title: "Feedback resolved" });
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setShowAddDialog(true)} disabled={versions.length === 0}>
          <Plus className="h-4 w-4" />Add Feedback
        </Button>
      </div>

      {allFeedback.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 gap-3">
            <MessageSquare className="h-8 w-8 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">No feedback yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {allFeedback.map((fb) => (
            <Card key={fb.id} className={fb.status === "RESOLVED" ? "opacity-60" : ""}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <Avatar className="h-7 w-7 shrink-0">
                      <AvatarImage src={fb.author?.avatar} />
                      <AvatarFallback className="text-[10px]">{getInitials(fb.author?.name ?? "U")}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-xs font-medium">{fb.author?.name ?? "Someone"}</span>
                        <Badge className={categoryColors[fb.category]}>{fb.category}</Badge>
                        <span className="text-xs text-muted-foreground">v{fb.versionNumber}</span>
                        <span className="text-xs text-muted-foreground">{formatRelativeDate(fb.created_at)}</span>
                      </div>
                      <p className="text-sm">{fb.content}</p>
                    </div>
                  </div>
                  {fb.status === "OPEN" && (
                    <Button variant="outline" size="sm" onClick={() => handleResolve(fb.id, fb.versionId)} disabled={pending} className="shrink-0">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Resolve
                    </Button>
                  )}
                  {fb.status === "RESOLVED" && (
                    <span className="text-xs text-green-600 flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="h-3.5 w-3.5" />Resolved
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Feedback</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Version</Label>
              <Select value={selectedVersionId} onValueChange={setSelectedVersionId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select version" />
                </SelectTrigger>
                <SelectContent>
                  {versions.map((v) => (
                    <SelectItem key={v.id} value={v.id}>v{v.version_number}{v.version_name ? ` · ${v.version_name}` : ""}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["DESIGN", "UX", "CONTENT", "DEVELOPMENT", "BUSINESS"].map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Feedback</Label>
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Describe your feedback…"
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
            <Button onClick={handleAddFeedback} disabled={pending || !content.trim()}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
