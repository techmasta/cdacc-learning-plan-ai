import { useState, useRef } from "react";
import { useListDocuments, useDeleteDocument, getListDocumentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { FolderOpen, Trash2, Upload, FileText, X, CheckCircle2, Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@clerk/react";

const tagLabels: Record<string, string> = {
  occupational_standard: "Occupational Standard",
  curriculum_design: "Curriculum Design",
  assessment_guideline: "Assessment Guideline",
  approval_template: "Approval Template",
  session_plan_sample: "Session Plan Sample",
  learning_plan_sample: "Learning Plan Sample",
  policy_or_procedure: "Policy / Procedure",
};

const fileTypeIcon: Record<string, string> = {
  pdf: "PDF",
  docx: "DOCX",
  txt: "TXT",
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DocumentsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getToken } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadTag, setUploadTag] = useState("");
  const [uploadCourse, setUploadCourse] = useState("");
  const [uploadLevel, setUploadLevel] = useState("");
  const [uploadUnitCode, setUploadUnitCode] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const { data: docs, isLoading } = useListDocuments(undefined, {
    query: { queryKey: getListDocumentsQueryKey() },
  });

  const deleteDoc = useDeleteDocument({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListDocumentsQueryKey() });
        toast({ title: "Document deleted" });
      },
    },
  });

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    if (file && !uploadTitle) {
      // Auto-fill title from filename (strip extension)
      setUploadTitle(file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "));
    }
  }

  function resetForm() {
    setSelectedFile(null);
    setUploadTitle("");
    setUploadTag("");
    setUploadCourse("");
    setUploadLevel("");
    setUploadUnitCode("");
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleUpload() {
    if (!selectedFile) {
      toast({ title: "Please select a file to upload", variant: "destructive" });
      return;
    }
    if (!uploadTitle.trim()) {
      toast({ title: "Please enter a document title", variant: "destructive" });
      return;
    }

    setUploading(true);
    setUploadProgress(10);

    try {
      const token = await getToken();
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("title", uploadTitle.trim());
      if (uploadTag) formData.append("tag", uploadTag);
      if (uploadCourse) formData.append("courseName", uploadCourse);
      if (uploadLevel) formData.append("level", uploadLevel);
      if (uploadUnitCode) formData.append("unitCode", uploadUnitCode);

      setUploadProgress(30);

      const res = await fetch("/api/documents/upload", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      setUploadProgress(80);

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Upload failed" }));
        throw new Error(err.error ?? "Upload failed");
      }

      setUploadProgress(100);
      queryClient.invalidateQueries({ queryKey: getListDocumentsQueryKey() });
      toast({ title: "Document uploaded successfully", description: "Text has been extracted and is ready for AI use." });
      setUploadOpen(false);
      resetForm();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      toast({ title: "Upload failed", description: msg, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  }

  return (
    <AppLayout
      title="Document Library"
      actions={
        <Dialog open={uploadOpen} onOpenChange={(open) => { setUploadOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2" data-testid="btn-add-document">
              <Upload className="w-4 h-4" /> Upload Document
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Upload Curriculum Document</DialogTitle>
              <DialogDescription>
                Upload a PDF, DOCX, or TXT file. The text will be extracted automatically and used as AI context when generating learning plans.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-1">

              {/* File Drop Zone */}
              <div
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors
                  ${selectedFile ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/50"}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files[0];
                  if (file) {
                    setSelectedFile(file);
                    if (!uploadTitle) setUploadTitle(file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "));
                  }
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.csv"
                  className="hidden"
                  onChange={handleFileChange}
                  data-testid="input-file"
                />
                {selectedFile ? (
                  <div className="flex items-center justify-center gap-3">
                    <CheckCircle2 className="w-6 h-6 text-primary flex-shrink-0" />
                    <div className="text-left min-w-0">
                      <p className="font-medium text-sm text-foreground truncate">{selectedFile.name}</p>
                      <p className="text-xs text-muted-foreground">{formatBytes(selectedFile.size)}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="ml-auto h-7 w-7 flex-shrink-0"
                      onClick={(e) => { e.stopPropagation(); setSelectedFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm font-medium text-foreground">Click or drag a file here</p>
                    <p className="text-xs text-muted-foreground mt-1">PDF, DOCX, TXT — up to 20 MB</p>
                  </>
                )}
              </div>

              {/* Title */}
              <div>
                <Label htmlFor="doc-title">Title *</Label>
                <Input
                  id="doc-title"
                  placeholder="e.g. CDACC Automotive Curriculum 2023"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="mt-1"
                  data-testid="input-doc-title"
                />
              </div>

              {/* Tag */}
              <div>
                <Label htmlFor="doc-tag">Document Type</Label>
                <Select value={uploadTag} onValueChange={setUploadTag}>
                  <SelectTrigger id="doc-tag" className="mt-1" data-testid="select-doc-tag">
                    <SelectValue placeholder="Select type (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(tagLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Optional metadata */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="doc-course" className="text-xs">Course Name</Label>
                  <Input
                    id="doc-course"
                    placeholder="e.g. Automotive"
                    value={uploadCourse}
                    onChange={(e) => setUploadCourse(e.target.value)}
                    className="mt-1 text-sm"
                  />
                </div>
                <div>
                  <Label htmlFor="doc-unit-code" className="text-xs">Unit Code</Label>
                  <Input
                    id="doc-unit-code"
                    placeholder="e.g. AES/4/2023"
                    value={uploadUnitCode}
                    onChange={(e) => setUploadUnitCode(e.target.value)}
                    className="mt-1 text-sm"
                  />
                </div>
              </div>

              {/* Upload progress */}
              {uploading && (
                <div>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>Uploading & extracting text…</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <Progress value={uploadProgress} className="h-2" />
                </div>
              )}

              <Button
                className="w-full gap-2"
                onClick={handleUpload}
                disabled={uploading || !selectedFile}
                data-testid="btn-submit-doc"
              >
                {uploading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Uploading…</>
                ) : (
                  <><Upload className="w-4 h-4" /> Upload Document</>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      }
    >
      <div className="mb-5 p-4 bg-primary/5 border border-primary/20 rounded-xl">
        <p className="text-sm text-foreground font-medium mb-0.5">How documents are used</p>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Uploaded documents are parsed for text and stored as AI context. When you generate a learning plan, you can select specific documents and the AI will reference them to produce CDACC-aligned, curriculum-specific session content.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      ) : !docs || docs.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center" data-testid="text-no-documents">
            <FolderOpen className="w-14 h-14 text-muted-foreground mx-auto mb-4" />
            <p className="font-semibold text-foreground mb-1">No documents yet</p>
            <p className="text-sm text-muted-foreground mb-5 max-w-sm mx-auto">
              Upload CDACC occupational standards, curriculum documents, or session plan samples. The AI will use them when generating plans.
            </p>
            <Button
              className="gap-2"
              onClick={() => setUploadOpen(true)}
              data-testid="btn-upload-first-doc"
            >
              <Upload className="w-4 h-4" /> Upload your first document
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {docs.map((doc) => (
            <div
              key={doc.id}
              data-testid={`doc-row-${doc.id}`}
              className="flex items-center justify-between p-4 bg-card border border-border rounded-xl hover:border-border/80 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-5 h-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm text-foreground truncate">{doc.title}</p>
                  <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 mt-0.5">
                    <span className="text-xs font-mono text-muted-foreground uppercase">
                      {fileTypeIcon[doc.fileType] ?? doc.fileType}
                    </span>
                    {doc.tag && (
                      <span className="text-xs text-muted-foreground">
                        {tagLabels[doc.tag] ?? doc.tag}
                      </span>
                    )}
                    {doc.courseName && (
                      <span className="text-xs text-muted-foreground">{doc.courseName}</span>
                    )}
                    {doc.unitCode && (
                      <span className="text-xs text-muted-foreground">{doc.unitCode}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                {doc.extractedText ? (
                  <Badge variant="secondary" className="text-xs gap-1 bg-green-50 text-green-700 border-green-200">
                    <CheckCircle2 className="w-3 h-3" /> AI Ready
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="text-xs text-muted-foreground">No text</Badge>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-destructive hover:text-destructive h-8 w-8"
                  onClick={() => deleteDoc.mutate({ id: doc.id })}
                  data-testid={`btn-delete-doc-${doc.id}`}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
