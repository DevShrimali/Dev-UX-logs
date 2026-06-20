"use client";

import { useState, useTransition, useEffect } from "react";
import { Plus, CheckCircle2, MessageSquare, Loader2, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { createFeedback, updateFeedback, createComment } from "@/lib/actions/feedback";
import { formatRelativeDate, getInitials } from "@/lib/utils";
import { toast } from "@/lib/hooks/use-toast";
import { cn } from "@/lib/utils";

const categoryColors: Record<string, string> = {
  DESIGN: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  UX: "bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
  CONTENT: "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
  DEVELOPMENT: "bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  BUSINESS: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
};

const statusFilter = ["ALL", "OPEN", "IN_PROGRESS", "RESOLVED", "WONT_FIX"] as const;

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  feedback: any[];
  versionId: string;
  projectId: string;
  activeFeedbackId?: string | null;
  onSelectFeedback?: (id: string | null) => void;
  draftCoords?: { x: number; y: number } | null;
  onClearDraft?: () => void;
}

export function FeedbackSection({
  feedback: initialFeedback,
  versionId,
  projectId,
  activeFeedbackId = null,
  onSelectFeedback,
  draftCoords = null,
  onClearDraft,
}: Props) {
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState<string>("OPEN");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("DESIGN");
  const [commentText, setCommentText] = useState("");
  const [pending, startTransition] = useTransition();

  const filtered = filter === "ALL" ? initialFeedback : initialFeedback.filter(f => f.status === filter);

  useEffect(() => {
    if (draftCoords) {
      setShowAdd(true);
    }
  }, [draftCoords]);

  useEffect(() => {
    if (activeFeedbackId) {
      setExpandedId(activeFeedbackId);
    }
  }, [activeFeedbackId]);

  const handleAdd = () => {
    if (!content.trim()) return;
    startTransition(async () => {
      const result = await createFeedback(versionId, projectId, {
        content,
        category,
        xPos: draftCoords?.x,
        yPos: draftCoords?.y,
      });
      if (result.error) {
        toast({ title: "Error", description: result.error, variant: "destructive" });
      } else {
        toast({ title: "Feedback added" });
        setShowAdd(false);
        setContent("");
        if (onClearDraft) onClearDraft();
      }
    });
  };

  const handleCancelAdd = () => {
    setShowAdd(false);
    setContent("");
    if (onClearDraft) onClearDraft();
  };

  const handleResolve = (feedbackId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    startTransition(async () => {
      await updateFeedback(feedbackId, projectId, versionId, { status: "RESOLVED" });
      toast({ title: "Resolved" });
    });
  };

  const handleComment = (feedbackId: string) => {
    if (!commentText.trim()) return;
    startTransition(async () => {
      await createComment(feedbackId, projectId, versionId, { content: commentText });
      setCommentText("");
      toast({ title: "Comment added" });
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-1.5 flex-wrap">
          {statusFilter.map(s => (
            <Button key={s} variant={filter === s ? "secondary" : "ghost"} size="sm" className="h-7 text-xs" onClick={() => setFilter(s)}>
              {s === "ALL" ? "All" : s.replace("_", " ")}
              {s !== "ALL" && <span className="ml-1 text-muted-foreground">({initialFeedback.filter(f => f.status === s).length})</span>}
            </Button>
          ))}
        </div>
        <Button size="sm" onClick={() => setShowAdd(true)}>
          <Plus className="h-4 w-4" />Add Feedback
        </Button>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-10 gap-2">
            <MessageSquare className="h-6 w-6 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">No {filter !== "ALL" ? filter.toLowerCase() : ""} feedback</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2 max-h-[75vh] overflow-y-auto pr-1.5 scrollbar-thin">
          {filtered.map((fb) => {
            const isExpanded = expandedId === fb.id;
            const isSelectedPin = activeFeedbackId === fb.id;
            const comments = fb.comments ?? [];
            return (
              <Card
                key={fb.id}
                onClick={() => onSelectFeedback?.(isSelectedPin ? null : fb.id)}
                className={cn(
                  "cursor-pointer transition-all duration-200",
                  fb.status === "RESOLVED" ? "opacity-70" : "",
                  isSelectedPin ? "border-primary ring-2 ring-primary/20 shadow-medium" : "hover:border-muted-foreground/30"
                )}
              >
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <Avatar className="h-7 w-7 shrink-0">
                      <AvatarImage src={fb.users?.avatar} />
                      <AvatarFallback className="text-[10px]">{getInitials(fb.users?.name ?? "U")}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <span className="text-xs font-medium">{fb.users?.name ?? "Someone"}</span>
                        <Badge className={categoryColors[fb.category]}>{fb.category}</Badge>
                        <span className="text-xs text-muted-foreground">{formatRelativeDate(fb.created_at)}</span>
                        {fb.x_pos !== null && fb.y_pos !== null && (
                          <span className="text-[10px] text-primary bg-primary/10 px-1 py-0.5 rounded font-mono">
                            📌 Pin
                          </span>
                        )}
                      </div>
                      <p className="text-sm">{fb.content}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {fb.status === "OPEN" && (
                        <Button variant="outline" size="sm" onClick={(e) => handleResolve(fb.id, e)} disabled={pending} className="h-7 text-xs">
                          <CheckCircle2 className="h-3.5 w-3.5" />Resolve
                        </Button>
                      )}
                      {fb.status !== "OPEN" && (
                        <span className="text-xs text-muted-foreground">{fb.status.replace("_", " ")}</span>
                      )}
                    </div>
                  </div>

                  {/* Comments toggle */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandedId(isExpanded ? null : fb.id);
                    }}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                    {comments.length} comment{comments.length !== 1 ? "s" : ""}
                  </button>

                  {isExpanded && (
                    <div className="pl-4 border-l space-y-3 mt-2" onClick={(e) => e.stopPropagation()}>
                      {comments.map((c: { id: string; users?: { avatar?: string; name?: string }; content: string; created_at: string }) => (
                        <div key={c.id} className="flex items-start gap-2">
                          <Avatar className="h-5 w-5 shrink-0">
                            <AvatarImage src={c.users?.avatar} />
                            <AvatarFallback className="text-[9px]">{getInitials(c.users?.name ?? "U")}</AvatarFallback>
                          </Avatar>
                          <div>
                            <span className="text-xs font-medium">{c.users?.name}</span>
                            <p className="text-xs mt-0.5">{c.content}</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">{formatRelativeDate(c.created_at)}</p>
                          </div>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <Textarea
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Reply…"
                          rows={2}
                          className="text-xs"
                        />
                        <Button size="sm" onClick={() => handleComment(fb.id)} disabled={pending || !commentText.trim()}>
                          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Send"}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={(open) => !open && handleCancelAdd()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Feedback {draftCoords && "at Pinpoint"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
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
              <Label>Feedback *</Label>
              <Textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Describe your feedback…" rows={4} />
            </div>
            {draftCoords && (
              <p className="text-xs text-muted-foreground italic">
                Feedback will be pinned at coordinates: X {Math.round(draftCoords.x)}%, Y {Math.round(draftCoords.y)}%
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCancelAdd}>Cancel</Button>
            <Button onClick={handleAdd} disabled={pending || !content.trim()}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
