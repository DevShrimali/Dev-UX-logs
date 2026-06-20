"use client";

import { useState, useTransition, useEffect, FocusEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Sparkles, Upload, FileImage, Globe, Building2, Folder, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { createVersion, fetchMetaImage } from "@/lib/actions/versions";
import { uploadVersionCover } from "@/lib/actions/storage";
import { createVersionSchema, type CreateVersionInput } from "@/lib/validations";
import { toast } from "@/lib/hooks/use-toast";

interface FormProps {
  projectId: string;
  projectName: string;
  clientName: string | null;
}

export function NewVersionForm({ projectId, projectName, clientName }: FormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [imageMode, setImageMode] = useState<"file" | "url">("file");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [showManualUrl, setShowManualUrl] = useState(false);

  const form = useForm<CreateVersionInput>({
    resolver: zodResolver(createVersionSchema),
    defaultValues: { status: "DRAFT", liveUrl: "", coverImage: "", versionName: "" },
  });

  const watchLiveUrl = form.watch("liveUrl");
  const watchCoverImageUrl = form.watch("coverImage");

  useEffect(() => {
    if (!coverFile) {
      setFilePreview(null);
      return;
    }
    const objectUrl = URL.createObjectURL(coverFile);
    setFilePreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [coverFile]);

  // Auto-fetch meta preview image on blur of liveUrl
  const handleLiveUrlBlur = async (e: FocusEvent<HTMLInputElement>) => {
    const value = e.target.value?.trim();
    if (!value) return;
    
    // Add protocol if missing
    let testUrl = value;
    if (!/^https?:\/\//i.test(testUrl)) {
      testUrl = "https://" + testUrl;
    }

    // Basic URL check
    try {
      new URL(testUrl);
    } catch {
      return;
    }

    setFetchingMeta(true);
    try {
      const res = await fetchMetaImage(testUrl);
      if (res.data) {
        form.setValue("coverImage", res.data);
        setImageMode("url");
        toast({
          title: "Preview image auto-fetched!",
          description: "Design cover preview updated automatically from the live link.",
        });
      }
    } catch (err) {
      console.warn("Auto-fetch preview failed", err);
    } finally {
      setFetchingMeta(false);
    }
  };

  const onSubmit = (data: CreateVersionInput) => {
    setError(null);
    startTransition(async () => {
      const submitData = {
        ...data,
        coverImage: imageMode === "url" ? data.coverImage : undefined,
      };

      const result = await createVersion(projectId, submitData);
      if (result.error) {
        setError(result.error);
        return;
      }

      if (imageMode === "file" && coverFile) {
        const formData = new FormData();
        formData.append("file", coverFile);
        const uploadResult = await uploadVersionCover(formData, result.data!.id, projectId);
        if (uploadResult.error) {
          toast({
            title: "Version created, but cover upload failed",
            description: uploadResult.error,
            variant: "destructive",
          });
        }
      }

      toast({ title: "Version created", description: `v${result.data?.versionNumber}` });
      router.push(`/projects/${projectId}/versions/${result.data?.id}`);
    });
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12 w-full max-w-none">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" asChild>
            <Link href={`/projects/${projectId}`}><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
              <span className="flex items-center gap-1"><Folder className="h-3 w-3" /> {projectName}</span>
              {clientName && (
                <>
                  <span>·</span>
                  <span className="flex items-center gap-1"><Building2 className="h-3 w-3" /> {clientName}</span>
                </>
              )}
            </div>
            <h1 className="text-xl font-bold tracking-tight mt-0.5">New Version</h1>
          </div>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{error}</div>
        )}

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
          {/* Left Column (Inputs) */}
          <div className="lg:col-span-3 space-y-6">
            <Card>
              <CardContent className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="versionName">Version Name</Label>
                    <Input id="versionName" {...form.register("versionName")} placeholder="e.g. Alpha Release" className="h-9 text-xs" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Status</Label>
                    <Select defaultValue="DRAFT" onValueChange={(v) => form.setValue("status", v as CreateVersionInput["status"])}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["DRAFT", "INTERNAL_REVIEW", "CLIENT_REVIEW", "APPROVED", "RELEASED"].map(s => (
                          <SelectItem key={s} value={s} className="text-xs">{s.replace("_", " ")}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="figmaUrl">Figma URL</Label>
                    <Input id="figmaUrl" {...form.register("figmaUrl")} placeholder="https://figma.com/file/…" className="h-9 text-xs" />
                    {form.formState.errors.figmaUrl && <p className="text-[10px] text-destructive">{form.formState.errors.figmaUrl.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="liveUrl" className="flex items-center justify-between">
                      <span>Live Preview URL</span>
                      {fetchingMeta && <span className="text-[10px] text-muted-foreground flex items-center gap-1"><Loader2 className="h-2.5 w-2.5 animate-spin" /> Fetching preview...</span>}
                    </Label>
                    <div className="relative">
                      <Input
                        id="liveUrl"
                        {...form.register("liveUrl")}
                        onBlur={handleLiveUrlBlur}
                        placeholder="https://preview.example.com"
                        className="h-9 text-xs pr-8"
                      />
                      <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center">
                        <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                    </div>
                    {form.formState.errors.liveUrl && <p className="text-[10px] text-destructive">{form.formState.errors.liveUrl.message}</p>}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="releaseDate">Release Date</Label>
                  <Input id="releaseDate" type="date" {...form.register("releaseDate")} className="w-full sm:w-48 h-9 text-xs" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="changelog">Changelog</Label>
                  <Textarea id="changelog" {...form.register("changelog")} placeholder="What changed in this version?&#10;• Updated navigation&#10;• New color system" rows={5} className="text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="designerNotes">Internal Notes</Label>
                  <Textarea id="designerNotes" {...form.register("designerNotes")} placeholder="Internal notes for the team…" rows={3} className="text-xs" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column (Design Preview & Upload) */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="overflow-hidden">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Design Cover Preview</Label>
                  <div className="flex gap-1.5 bg-muted p-0.5 rounded text-[10px]">
                    <button
                      type="button"
                      onClick={() => { setImageMode("file"); setDraftUrl(""); }}
                      className={`px-2 py-0.5 rounded transition-colors ${imageMode === "file" ? "bg-background text-foreground font-semibold shadow-sm" : "text-muted-foreground"}`}
                    >
                      File Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageMode("url")}
                      className={`px-2 py-0.5 rounded transition-colors ${imageMode === "url" ? "bg-background text-foreground font-semibold shadow-sm" : "text-muted-foreground"}`}
                    >
                      Image URL
                    </button>
                  </div>
                </div>

                {/* Upload Placeholder / Image Preview */}
                <div className="relative rounded-lg border-2 border-dashed border-muted-foreground/20 hover:border-muted-foreground/35 transition-colors aspect-video w-full flex flex-col items-center justify-center bg-muted/20 overflow-hidden group">
                  {imageMode === "file" && filePreview ? (
                    <img src={filePreview} alt="Selected file preview" className="w-full h-full object-cover" />
                  ) : imageMode === "url" && watchCoverImageUrl ? (
                    <img src={watchCoverImageUrl} alt="Fetched preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="p-6 flex flex-col items-center justify-center text-center space-y-2 pointer-events-none">
                      <div className="p-3 bg-muted rounded-full text-muted-foreground"><FileImage className="h-6 w-6" /></div>
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold">No design cover loaded</p>
                        <p className="text-[10px] text-muted-foreground">Drag a design file, click upload, or enter a Live URL to auto-extract.</p>
                      </div>
                    </div>
                  )}

                  {imageMode === "file" && (
                    <label className="absolute inset-0 cursor-pointer flex items-center justify-center bg-black/0 hover:bg-black/40 text-transparent hover:text-white transition-colors duration-150 font-semibold text-xs gap-1.5">
                      <Upload className="h-4 w-4" />
                      Change Cover Image
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setCoverFile(file);
                        }}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* File picker detail */}
                {imageMode === "file" && !coverFile && (
                  <div className="flex justify-center">
                    <label className="cursor-pointer text-xs text-primary font-semibold hover:underline flex items-center gap-1">
                      <Upload className="h-3.5 w-3.5" /> Upload File
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setCoverFile(file);
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}

                {imageMode === "file" && coverFile && (
                  <div className="flex items-center gap-2 text-xs bg-muted/50 p-2 rounded border">
                    <FileImage className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="truncate flex-1 font-medium">{coverFile.name}</span>
                    <button type="button" onClick={() => setCoverFile(null)} className="text-destructive font-semibold hover:underline">Remove</button>
                  </div>
                )}

                {/* Manual URL Link */}
                {imageMode === "url" && !showManualUrl && (
                  <div className="text-center pt-1">
                    <button type="button" onClick={() => setShowManualUrl(true)} className="text-[11px] text-muted-foreground hover:text-foreground font-semibold hover:underline">
                      Enter URL manually
                    </button>
                  </div>
                )}

                {/* Manual URL input hidden by default */}
                {imageMode === "url" && showManualUrl && (
                  <div className="space-y-1.5 animate-slide-down">
                    <Label htmlFor="coverImage">Image URL</Label>
                    <Input
                      id="coverImage"
                      {...form.register("coverImage")}
                      placeholder="https://example.com/image.png"
                      className="h-8 text-xs"
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" type="button" size="sm" asChild>
                <Link href={`/projects/${projectId}`}>Cancel</Link>
              </Button>
              <Button type="submit" size="sm" disabled={pending}>
                {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Create Version
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

// Stub function to support typescript state syncing
function setDraftUrl(arg0: string) {
  // no-op
}
