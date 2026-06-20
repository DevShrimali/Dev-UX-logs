"use client";

import { useState, useTransition } from "react";
import { Plus, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { createClientRecord } from "@/lib/actions/clients";
import { createClientSchema, type CreateClientInput } from "@/lib/validations";
import { toast } from "@/lib/hooks/use-toast";

export function NewClientDialog() {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const form = useForm<CreateClientInput>({ resolver: zodResolver(createClientSchema) });

  const onSubmit = (data: CreateClientInput) => {
    startTransition(async () => {
      const result = await createClientRecord(data);
      if (result.error) toast({ title: "Error", description: result.error, variant: "destructive" });
      else { toast({ title: "Client added", description: result.data?.name }); setOpen(false); form.reset(); }
    });
  };

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />Add Client
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Client</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-2">
                <Label>Name *</Label>
                <Input {...form.register("name")} placeholder="Alex Johnson" />
                {form.formState.errors.name && <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>}
              </div>
              <div className="col-span-2 space-y-2">
                <Label>Email *</Label>
                <Input type="email" {...form.register("email")} placeholder="alex@company.com" />
                {form.formState.errors.email && <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Company</Label>
                <Input {...form.register("company")} placeholder="Acme Corp" />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input {...form.register("phone")} placeholder="+1 (555) 000-0000" />
              </div>
              <div className="col-span-2 space-y-2">
                <Label>Website</Label>
                <Input {...form.register("website")} placeholder="https://example.com" />
              </div>
              <div className="col-span-2 space-y-2">
                <Label>Notes</Label>
                <Textarea {...form.register("notes")} placeholder="Internal notes about this client…" rows={2} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={pending}>
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}Add Client
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
