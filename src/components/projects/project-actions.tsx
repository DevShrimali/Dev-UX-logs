"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Pencil, Copy, Archive, Trash2, Settings } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { deleteProject, archiveProject, duplicateProject } from "@/lib/actions/projects";
import { toast } from "@/lib/hooks/use-toast";

interface Props {
  projectId: string;
  projectName: string;
  status: string;
}

export function ProjectActions({ projectId, projectName, status }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const handleArchive = () => {
    startTransition(async () => {
      const result = await archiveProject(projectId);
      if (result.error) toast({ title: "Error", description: result.error, variant: "destructive" });
      else toast({ title: "Project archived" });
    });
  };

  const handleDuplicate = () => {
    startTransition(async () => {
      const result = await duplicateProject(projectId);
      if (result.error) toast({ title: "Error", description: result.error, variant: "destructive" });
      else {
        toast({ title: "Project duplicated", description: result.data?.name });
        router.push(`/projects/${result.data?.id}`);
      }
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      await deleteProject(projectId);
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" disabled={pending}>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem asChild>
            <Link href={`/projects/${projectId}/settings`}><Pencil className="h-4 w-4" />Edit Project</Link>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleDuplicate}>
            <Copy className="h-4 w-4" />Duplicate
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {status !== "ARCHIVED" && (
            <DropdownMenuItem onClick={handleArchive} className="text-muted-foreground">
              <Archive className="h-4 w-4" />Archive
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => setShowDeleteDialog(true)}
          >
            <Trash2 className="h-4 w-4" />Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &ldquo;{projectName}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. All versions, feedback, and attachments will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleDelete}
            >
              Delete Project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
