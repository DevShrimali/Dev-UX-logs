import { createClient } from "@/lib/supabase/server";
import { ActivityTimeline } from "@/components/shared/activity-timeline";
import { Card, CardContent } from "@/components/ui/card";
import { Activity } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Timeline" };

export default async function TimelinePage() {
  const supabase = await createClient();

  const { data } = await supabase
    .from("activities")
    .select("*, users(name, avatar), projects(name, slug)")
    .order("created_at", { ascending: false })
    .limit(100);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const activities = (data ?? []) as any[];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold">Timeline</h1>
        <p className="text-sm text-muted-foreground mt-1">Complete activity history across all projects</p>
      </div>

      <Card>
        <CardContent className="p-6">
          {activities.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Activity className="h-8 w-8 text-muted-foreground/50" />
              <p className="text-muted-foreground text-sm">No activity yet</p>
            </div>
          ) : (
            <ActivityTimeline activities={activities} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
