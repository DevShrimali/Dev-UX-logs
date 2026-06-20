"use client";

import { useState, useTransition, useEffect } from "react";
import { Globe, Lock, Copy, Check, Share2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { toggleProjectShare } from "@/lib/actions/projects";
import { cn } from "@/lib/utils";

interface Props {
  projectId: string;
  isPublic: boolean;
  shareToken: string | null;
  shareUrl: string | null;
}

export function ShareToggle({ projectId, isPublic: initialPublic, shareToken: initialToken, shareUrl: initialUrl }: Props) {
  const [isPublic, setIsPublic] = useState(initialPublic);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (typeof window !== "undefined" && initialPublic && initialToken) {
      setShareUrl(`${window.location.origin}/share/${initialToken}`);
    }
  }, [initialPublic, initialToken]);

  function handleToggle() {
    startTransition(async () => {
      const result = await toggleProjectShare(projectId, !isPublic);
      if (!result.error) {
        const nextPublic = !isPublic;
        setIsPublic(nextPublic);
        if (result.shareUrl && typeof window !== "undefined") {
          const path = result.shareUrl.substring(result.shareUrl.indexOf("/share/"));
          setShareUrl(`${window.location.origin}${path}`);
        } else {
          setShareUrl(null);
        }
      }
    });
  }

  function copyLink() {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className={cn(isPublic && "border-emerald-300 text-emerald-700 hover:bg-emerald-50")}>
          {isPublic ? <Globe className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
          Share
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-4 space-y-4" align="end">
        <div>
          <h4 className="text-sm font-semibold">Share project</h4>
          <p className="text-xs text-muted-foreground mt-0.5">
            Anyone with the link can view timeline, versions, feedback, and project details.
          </p>
        </div>

        {/* Toggle */}
        <div className="flex items-center justify-between rounded-lg border p-3">
          <div className="flex items-center gap-2">
            {isPublic
              ? <Globe className="h-4 w-4 text-emerald-600" />
              : <Lock className="h-4 w-4 text-muted-foreground" />
            }
            <div>
              <p className="text-xs font-medium">{isPublic ? "Public link active" : "Private"}</p>
              <p className="text-[11px] text-muted-foreground">
                {isPublic ? "Anyone with the link can view" : "Only team members can access"}
              </p>
            </div>
          </div>
          <button
            onClick={handleToggle}
            disabled={isPending}
            className={cn(
              "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isPublic ? "bg-emerald-500" : "bg-input",
              isPending && "opacity-50 cursor-not-allowed"
            )}
          >
            <span
              className={cn(
                "pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-lg ring-0 transition-transform duration-200",
                isPublic ? "translate-x-4" : "translate-x-0"
              )}
            />
          </button>
        </div>

        {/* Link row */}
        {isPublic && shareUrl && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 rounded-md bg-muted px-3 py-2">
              <span className="text-xs text-muted-foreground truncate flex-1 font-mono">{shareUrl}</span>
              <button
                onClick={copyLink}
                className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
            <Button variant="outline" size="sm" className="w-full" asChild>
              <a href={shareUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" /> Preview as viewer
              </a>
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
