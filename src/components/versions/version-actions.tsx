"use client";

import { useTransition, useState } from "react";
import Link from "next/link";
import { MoreHorizontal, Pencil, CheckCircle2, Trash2, RotateCcw } from "lucide-react";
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
import { updateVersion, deleteVersion } from "@/lib/actions/versions";
import { toast } from "@/lib/hooks/use-toast";
import { useRouter } from "next/navigation";

interface Props { versionId: string; projectId: string; status: string }

export function VersionActions({ versionId, projectId, status }: Props) {
  const [pending, startTransition] = useTransition();
  const [showDelete, setShowDelete] = useState(false);
  const router = useRouter();

  const handleApprove = () => {
    startTransition(async () => {
      const result = await updateVersion(projectId, versionId, { status: "APPROVED" });
      if (result.error) toast({ title: "Error", description: result.error, variant: "destructive" });
      else toast({ title: "Version approved", variant: "default" });
    });
  };

  const handleRelease = () => {
    startTransition(async () => {
      const result = await updateVersion(projectId, versionId, { status: "RELEASED" });
      if (result.error) toast({ title: "Error", description: result.error, variant: "destructive" });
      else toast({ title: "Version released" });
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      await deleteVersion(projectId, versionId);
      toast({ title: "Version deleted" });
      router.push(`/projects/${projectId}`);
    });
  };

  return (
    <>
      {status !== "APPROVED" && status !== "RELEASED" && (
        <Button size="sm" variant="success" onClick={handleApprove} disabled={pending}>
          <CheckCircle2 className="h-4 w-4" />Approve
        </Button>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" disabled={pending}>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem asChild>
            <Link href={`/projects/${projectId}/versions/${versionId}/edit`}>
              <Pencil className="h-4 w-4" />Edit Version
            </Link>
          </DropdownMenuItem>
          {status === "APPROVED" && (
            <DropdownMenuItem onClick={handleRelease}>
              <CheckCircle2 className="h-4 w-4" />Mark Released
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setShowDelete(true)}>
            <Trash2 className="h-4 w-4" />Delete Version
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this version?</AlertDialogTitle>
            <AlertDialogDescription>All feedback and history for this version will be permanently deleted.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={handleDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
