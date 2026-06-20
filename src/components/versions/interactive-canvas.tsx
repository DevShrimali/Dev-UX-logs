"use client";

import { useState, useRef, MouseEvent } from "react";
import { motion } from "framer-motion";
import { MessageSquare, Pin } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface FeedbackItem {
  id: string;
  x_pos: number | null;
  y_pos: number | null;
  content: string;
  category: string;
  status: string;
  users?: {
    name: string;
    avatar: string | null;
  } | null;
}

interface CanvasProps {
  coverImage: string;
  feedback: FeedbackItem[];
  activeFeedbackId: string | null;
  onSelectFeedback: (id: string | null) => void;
  onAddFeedbackAtCoordinates: (x: number, y: number) => void;
}

const categoryColors: Record<string, string> = {
  DESIGN: "bg-blue-500 border-blue-200 text-white",
  UX: "bg-purple-500 border-purple-200 text-white",
  CONTENT: "bg-green-500 border-green-200 text-white",
  DEVELOPMENT: "bg-orange-500 border-orange-200 text-white",
  BUSINESS: "bg-red-500 border-red-200 text-white",
};

export function InteractiveDesignCanvas({
  coverImage,
  feedback,
  activeFeedbackId,
  onSelectFeedback,
  onAddFeedbackAtCoordinates,
}: CanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [draftPin, setDraftPin] = useState<{ x: number; y: number } | null>(null);

  const handleCanvasClick = (e: MouseEvent<HTMLDivElement>) => {
    // If clicking a pin, don't drop a draft pin
    const target = e.target as HTMLElement;
    if (target.closest(".feedback-pin")) return;

    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setDraftPin({ x, y });
    onAddFeedbackAtCoordinates(x, y);
  };

  const handleClearDraft = () => {
    setDraftPin(null);
  };

  // Filter out feedback items that have coordinate values
  const pinnedFeedback = feedback.filter((f) => f.x_pos !== null && f.y_pos !== null);

  return (
    <TooltipProvider delayDuration={100}>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
            <Pin className="h-3 w-3 text-primary" /> Click anywhere on the design image to drop a feedback pin.
          </p>
          {draftPin && (
            <button
              onClick={handleClearDraft}
              className="text-xs text-destructive hover:underline font-medium"
            >
              Clear placed pin
            </button>
          )}
        </div>

        <div
          ref={containerRef}
          onClick={handleCanvasClick}
          className="relative rounded-xl border bg-muted overflow-hidden cursor-crosshair group shadow-medium select-none"
        >
          {/* Design Image */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverImage}
            alt="Design Preview"
            className="w-full h-auto max-h-[70vh] object-contain mx-auto"
            draggable={false}
          />

          {/* Interactive Pins Overlay */}
          {pinnedFeedback.map((fb, idx) => {
            const isSelected = activeFeedbackId === fb.id;
            const x = fb.x_pos!;
            const y = fb.y_pos!;

            return (
              <div
                key={fb.id}
                className="absolute feedback-pin"
                style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" }}
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <motion.button
                      whileHover={{ scale: 1.2 }}
                      animate={isSelected ? { scale: [1, 1.2, 1], zIndex: 30 } : { scale: 1, zIndex: 10 }}
                      transition={isSelected ? { repeat: Infinity, duration: 1.5 } : {}}
                      onClick={() => onSelectFeedback(isSelected ? null : fb.id)}
                      className={cn(
                        "h-6 w-6 rounded-full flex items-center justify-center border-2 shadow-strong transition-all duration-200",
                        categoryColors[fb.category] || "bg-primary border-background text-primary-foreground",
                        isSelected ? "ring-4 ring-primary/40 scale-110" : "hover:brightness-110",
                        fb.status === "RESOLVED" && "opacity-50 line-through"
                      )}
                    >
                      <span className="text-[10px] font-bold">
                        {fb.category.charAt(0)}
                      </span>
                    </motion.button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs p-3 space-y-1.5 shadow-medium">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-xs font-semibold text-foreground">
                        {fb.users?.name || "Someone"}
                      </span>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted">
                        {fb.category}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{fb.content}</p>
                  </TooltipContent>
                </Tooltip>
              </div>
            );
          })}

          {/* Draft Pin */}
          {draftPin && (
            <div
              className="absolute pointer-events-none"
              style={{ left: `${draftPin.x}%`, top: `${draftPin.y}%`, transform: "translate(-50%, -50%)" }}
            >
              <div className="relative flex h-6 w-6 items-center justify-center rounded-full bg-primary border-2 border-background text-primary-foreground shadow-strong animate-bounce">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                <MessageSquare className="h-3 w-3" />
              </div>
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
