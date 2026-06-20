import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatRelativeDate, getInitials } from "@/lib/utils";
import {
  FolderOpen, GitBranch, MessageSquare, CheckCircle2,
  Upload, Users, ArrowRightLeft, Activity,
} from "lucide-react";

const activityConfig: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  PROJECT_CREATED:   { label: "created this project", icon: FolderOpen, color: "text-blue-500 bg-blue-50 dark:bg-blue-950" },
  PROJECT_UPDATED:   { label: "updated the project", icon: FolderOpen, color: "text-gray-500 bg-gray-50 dark:bg-gray-900" },
  PROJECT_ARCHIVED:  { label: "archived the project", icon: FolderOpen, color: "text-gray-500 bg-gray-50 dark:bg-gray-900" },
  VERSION_CREATED:   { label: "added a new version", icon: GitBranch, color: "text-purple-500 bg-purple-50 dark:bg-purple-950" },
  VERSION_UPDATED:   { label: "updated a version", icon: GitBranch, color: "text-purple-500 bg-purple-50 dark:bg-purple-950" },
  VERSION_APPROVED:  { label: "approved a version", icon: CheckCircle2, color: "text-green-500 bg-green-50 dark:bg-green-950" },
  VERSION_RELEASED:  { label: "released a version", icon: GitBranch, color: "text-emerald-500 bg-emerald-50 dark:bg-emerald-950" },
  FEEDBACK_ADDED:    { label: "left feedback", icon: MessageSquare, color: "text-amber-500 bg-amber-50 dark:bg-amber-950" },
  FEEDBACK_RESOLVED: { label: "resolved feedback", icon: CheckCircle2, color: "text-green-500 bg-green-50 dark:bg-green-950" },
  FILE_UPLOADED:     { label: "uploaded a file", icon: Upload, color: "text-blue-500 bg-blue-50 dark:bg-blue-950" },
  MEMBER_ADDED:      { label: "added a team member", icon: Users, color: "text-indigo-500 bg-indigo-50 dark:bg-indigo-950" },
  STATUS_CHANGED:    { label: "changed the status", icon: ArrowRightLeft, color: "text-orange-500 bg-orange-50 dark:bg-orange-950" },
  COMMENT_ADDED:     { label: "added a comment", icon: MessageSquare, color: "text-gray-500 bg-gray-50 dark:bg-gray-900" },
};

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  activities: any[];
}

export function ActivityTimeline({ activities }: Props) {
  if (activities.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
        <Activity className="h-8 w-8 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">No activity yet</p>
      </div>
    );
  }

  return (
    <div className="relative space-y-0 pl-6">
      {/* Vertical line */}
      <div className="absolute left-[22px] top-4 bottom-4 w-px bg-border" />

      {activities.map((activity, idx) => {
        const config = activityConfig[activity.type] ?? { label: activity.type, icon: Activity, color: "text-gray-500 bg-gray-50" };
        const Icon = config.icon;
        const user = activity.users;
        const meta = activity.metadata as Record<string, unknown> | null;
        
        const link = activity.version_id 
          ? `/projects/${activity.project_id}/versions/${activity.version_id}`
          : activity.project_id
            ? `/projects/${activity.project_id}`
            : "#";

        return (
          <Link href={link} key={activity.id} className="relative flex gap-4 pb-6 group cursor-pointer block" prefetch={false}>
            {/* Icon */}
            <div className={`absolute -left-6 flex h-8 w-8 items-center justify-center rounded-full border-2 border-background shrink-0 transition-transform group-hover:scale-110 ${config.color}`}>
              <Icon className="h-3.5 w-3.5" />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 pt-1.5 pl-4">
              <div className="flex items-center gap-2 flex-wrap text-sm text-muted-foreground transition-colors group-hover:text-foreground">
                <Avatar className="h-5 w-5">
                  <AvatarImage src={user?.avatar} />
                  <AvatarFallback className="text-[10px] font-semibold">{getInitials(user?.name ?? "U")}</AvatarFallback>
                </Avatar>
                <span className="text-sm">
                  <span className="font-semibold text-foreground group-hover:underline">{user?.name ?? "Someone"}</span>
                  {" "}{config.label}
                  {activity.projects?.name && (
                    <span className="text-muted-foreground font-normal"> · <span className="font-semibold text-foreground">{activity.projects.name}</span></span>
                  )}
                </span>
                {!!meta?.name && <span className="text-xs text-muted-foreground">· &ldquo;{String(meta.name)}&rdquo;</span>}
                {!!meta?.versionNumber && <span className="text-xs font-mono font-medium text-foreground bg-muted px-1.5 py-0.5 rounded border">v{String(meta.versionNumber)}</span>}
              </div>
              <p className="text-[10px] text-muted-foreground/60 mt-1">{formatRelativeDate(activity.created_at)}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
