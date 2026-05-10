import { useState } from "react";
import { useParams, useLocation } from "wouter";
import {
  useGetPlan, useUpdatePlan, useGeneratePlan, useDeletePlan, useCreateApproval, useCreateComment,
  getGetPlanQueryKey, getListPlansQueryKey, useGenerateAllSessionPlans,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Zap, Trash2, Download, Send, MessageSquare, CheckCircle, Loader2, Calendar, BookOpen } from "lucide-react";
import { Link } from "wouter";
import SessionTable from "@/components/SessionTable";
import TimetableTab from "@/components/TimetableTab";

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700 border-gray-200",
  trainer_review: "bg-blue-100 text-blue-700 border-blue-200",
  hod_review: "bg-yellow-100 text-yellow-700 border-yellow-200",
  iqa_review: "bg-orange-100 text-orange-700 border-orange-200",
  approved: "bg-green-100 text-green-700 border-green-200",
  rejected: "bg-red-100 text-red-700 border-red-200",
};

const statusLabels: Record<string, string> = {
  draft: "Draft",
  trainer_review: "Trainer Review",
  hod_review: "HOD Review",
  iqa_review: "IQA Review",
  approved: "Approved",
  rejected: "Rejected",
};

export default function PlanDetail() {
  const params = useParams<{ id: string }>();
  const planId = parseInt(params.id);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getToken } = useAuth();

  const [generating, setGenerating] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [specificOutcomes, setSpecificOutcomes] = useState("");
  const [newComment, setNewComment] = useState("");
  const [showGeneratePanel, setShowGeneratePanel] = useState(false);

  const { data: plan, isLoading } = useGetPlan(planId, {
    query: { queryKey: getGetPlanQueryKey(planId) },
  });

  const updatePlan = useUpdatePlan({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetPlanQueryKey(planId) }),
    },
  });

  const generatePlan = useGeneratePlan({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPlanQueryKey(planId) });
        setGenerating(false);
        setShowGeneratePanel(false);
        toast({ title: "Plan generated successfully!" });
      },
      onError: () => {
        setGenerating(false);
        toast({ title: "Generation failed", variant: "destructive" });
      },
    },
  });

  const deletePlan = useDeletePlan({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPlansQueryKey() });
        toast({ title: "Plan deleted" });
        setLocation("/plans");
      },
    },
  });

  const createApproval = useCreateApproval({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPlanQueryKey(planId) });
        toast({ title: "Action submitted successfully" });
      },
    },
  });

  const createComment = useCreateComment({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPlanQueryKey(planId) });
        setNewComment("");
        toast({ title: "Comment added" });
      },
    },
  });

  async function handleDownload() {
    setDownloading(true);
    try {
      const token = await getToken();
      const res = await fetch(`/api/plans/${planId}/download`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const match = disposition.match(/filename="([^"]+)"/);
      a.href = url;
      a.download = match?.[1] ?? `learning-plan-${planId}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({ title: "Document downloaded successfully" });
    } catch {
      toast({ title: "Download failed", description: "Could not generate the Word document.", variant: "destructive" });
    } finally {
      setDownloading(false);
    }
  }

  function handleGenerate() {
    setGenerating(true);
    generatePlan.mutate({
      id: planId,
      data: {
        documentType: "both",
        specificOutcomes: specificOutcomes || undefined,
      },
    });
  }

  function handleSubmitForReview() {
    updatePlan.mutate({ id: planId, data: { status: "trainer_review" } });
    toast({ title: "Plan submitted for review" });
  }

  function handleApprove(stage: "trainer_review" | "hod_review" | "iqa_review" | "final_approval") {
    createApproval.mutate({
      id: planId,
      data: { stage, status: "approved" },
    });
  }

  function handleAddComment() {
    if (!newComment.trim()) return;
    createComment.mutate({ id: planId, data: { content: newComment } });
  }

  if (isLoading) {
    return (
      <AppLayout title="Loading...">
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AppLayout>
    );
  }

  if (!plan) {
    return (
      <AppLayout title="Not Found">
        <div className="text-center py-20">
          <p className="text-muted-foreground">Plan not found</p>
          <Link href="/plans">
            <Button className="mt-4">Back to Plans</Button>
          </Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title={plan.unitTitle}
      actions={
        <div className="flex items-center gap-2">
          <Link href="/plans">
            <Button variant="outline" size="sm" className="gap-2" data-testid="btn-back">
              <ArrowLeft className="w-4 h-4" /> Back
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={handleDownload}
            disabled={downloading}
            data-testid="btn-download-docx"
          >
            {downloading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Exporting…</>
            ) : (
              <><Download className="w-4 h-4" /> Download DOCX</>
            )}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => setShowGeneratePanel(!showGeneratePanel)}
            data-testid="btn-generate"
          >
            <Zap className="w-4 h-4" />
            Generate
          </Button>
          {plan.status === "draft" && (
            <Button size="sm" className="gap-2" onClick={handleSubmitForReview} data-testid="btn-submit-review">
              <Send className="w-4 h-4" />
              Submit
            </Button>
          )}
        </div>
      }
    >
      {/* Plan Header */}
      <div className="flex flex-wrap items-start gap-3 mb-5">
        <span
          className={`text-xs px-3 py-1 rounded-full font-medium border ${statusColors[plan.status] ?? "bg-gray-100 text-gray-700"}`}
          data-testid="plan-status"
        >
          {statusLabels[plan.status] ?? plan.status}
        </span>
        <span className="text-sm text-muted-foreground">v{plan.versionNumber}</span>
        {plan.unitCode && <span className="text-sm text-muted-foreground">{plan.unitCode}</span>}
        {plan.level && <span className="text-sm text-muted-foreground">{plan.level}</span>}
      </div>

      {/* Plan Info Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        {[
          { label: "Trainer", value: plan.trainerName ?? "—" },
          { label: "Sessions", value: plan.numberOfSessions?.toString() ?? "—" },
          { label: "Duration", value: plan.sessionDuration ?? "—" },
          { label: "Delivery", value: plan.deliveryMode ?? "—" },
        ].map(({ label, value }) => (
          <div key={label} className="bg-card border border-border rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-1">{label}</p>
            <p className="text-sm font-medium text-foreground truncate" data-testid={`info-${label.toLowerCase()}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* AI Generate Panel */}
      {showGeneratePanel && (
        <Card className="mb-5 border-primary/30 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2 text-primary">
              <Zap className="w-4 h-4" />
              AI Plan Generation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Specific Outcomes (optional)</label>
              <Textarea
                placeholder="Describe specific learning outcomes, skills, or competencies to focus on..."
                value={specificOutcomes}
                onChange={(e) => setSpecificOutcomes(e.target.value)}
                rows={3}
                data-testid="input-outcomes"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowGeneratePanel(false)}>Cancel</Button>
              <Button size="sm" onClick={handleGenerate} disabled={generating} data-testid="btn-start-generate">
                {generating ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating...</> : <><Zap className="w-4 h-4 mr-2" />Generate Plan</>}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs defaultValue="sessions">
        <TabsList className="mb-4">
          <TabsTrigger value="sessions" data-testid="tab-sessions">Sessions ({plan.sessions?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="timetable" data-testid="tab-timetable">
            <Calendar className="w-3 h-3 mr-1.5" />Timetable
          </TabsTrigger>
          <TabsTrigger value="approvals" data-testid="tab-approvals">Approvals ({plan.approvals?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="comments" data-testid="tab-comments">Comments ({plan.comments?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="details" data-testid="tab-details">Details</TabsTrigger>
        </TabsList>

        <TabsContent value="sessions">
          <SessionTable planId={planId} sessions={plan.sessions ?? []} planStatus={plan.status} />
        </TabsContent>

        <TabsContent value="timetable">
          <TimetableTab planId={planId} />
        </TabsContent>

        <TabsContent value="approvals">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Approval Workflow</CardTitle>
            </CardHeader>
            <CardContent>
              {plan.status !== "draft" && (
                <div className="mb-4 p-3 bg-primary/5 border border-primary/20 rounded-lg flex items-center gap-3">
                  <CheckCircle className="w-4 h-4 text-primary flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Current Stage: {statusLabels[plan.status] ?? plan.status}</p>
                    {plan.status === "trainer_review" && (
                      <Button size="sm" className="mt-2 gap-2" onClick={() => handleApprove("trainer_review")} data-testid="btn-approve-trainer">
                        <CheckCircle className="w-4 h-4" /> Approve as Trainer
                      </Button>
                    )}
                    {plan.status === "hod_review" && (
                      <Button size="sm" className="mt-2 gap-2" onClick={() => handleApprove("hod_review")} data-testid="btn-approve-hod">
                        <CheckCircle className="w-4 h-4" /> Approve as HOD
                      </Button>
                    )}
                    {plan.status === "iqa_review" && (
                      <Button size="sm" className="mt-2 gap-2" onClick={() => handleApprove("iqa_review")} data-testid="btn-approve-iqa">
                        <CheckCircle className="w-4 h-4" /> Approve as IQA
                      </Button>
                    )}
                  </div>
                </div>
              )}
              {plan.approvals && plan.approvals.length > 0 ? (
                <div className="space-y-3">
                  {plan.approvals.map((a) => (
                    <div key={a.id} data-testid={`approval-${a.id}`} className="flex items-start gap-3 p-3 border border-border rounded-lg">
                      <div className={`w-2 h-2 mt-1.5 rounded-full flex-shrink-0 ${a.status === "approved" ? "bg-green-500" : "bg-red-500"}`} />
                      <div>
                        <p className="text-sm font-medium">{a.stage} — {a.status}</p>
                        {a.approverName && <p className="text-xs text-muted-foreground">{a.approverName}</p>}
                        {a.comments && <p className="text-xs text-muted-foreground mt-1">{a.comments}</p>}
                        <p className="text-xs text-muted-foreground">{new Date(a.createdAt).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-6">No approvals yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="comments">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Comments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 mb-4">
                <Textarea
                  placeholder="Add a comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  rows={2}
                  className="flex-1"
                  data-testid="input-comment"
                />
                <Button size="sm" onClick={handleAddComment} disabled={!newComment.trim()} data-testid="btn-add-comment">
                  <MessageSquare className="w-4 h-4" />
                </Button>
              </div>
              {plan.comments && plan.comments.length > 0 ? (
                <div className="space-y-3">
                  {plan.comments.map((c) => (
                    <div key={c.id} data-testid={`comment-${c.id}`} className="p-3 border border-border rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-xs font-medium text-foreground">{c.userName ?? "Anonymous"}</p>
                        <p className="text-xs text-muted-foreground">{new Date(c.createdAt).toLocaleString()}</p>
                      </div>
                      <p className="text-sm text-foreground">{c.content}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-6">No comments yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="details">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Plan Details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {[
                  { label: "Unit Title", value: plan.unitTitle },
                  { label: "Unit Code", value: plan.unitCode },
                  { label: "Level", value: plan.level },
                  { label: "Trainer", value: plan.trainerName },
                  { label: "Class", value: plan.className },
                  { label: "Trainees", value: plan.numberOfTrainees?.toString() },
                  { label: "Sessions", value: plan.numberOfSessions?.toString() },
                  { label: "Session Duration", value: plan.sessionDuration },
                  { label: "Total Duration", value: plan.totalDuration },
                  { label: "Delivery Mode", value: plan.deliveryMode },
                  { label: "Date Prepared", value: plan.dateOfPreparation },
                  { label: "Date Revised", value: plan.dateOfRevision },
                ].map(({ label, value }) => value ? (
                  <div key={label}>
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-medium mt-0.5">{value}</dd>
                  </div>
                ) : null)}
              </dl>
              {plan.complianceFlags && (
                <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-xs font-medium text-yellow-800 mb-1">Compliance / Performance Criteria</p>
                  <p className="text-xs text-yellow-700 line-clamp-3">{plan.complianceFlags}</p>
                </div>
              )}
              <div className="mt-6 pt-4 border-t border-border flex gap-2">
                <Button
                  variant="destructive"
                  size="sm"
                  className="gap-2"
                  onClick={() => deletePlan.mutate({ id: planId })}
                  data-testid="btn-delete-plan"
                >
                  <Trash2 className="w-4 h-4" /> Delete Plan
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AppLayout>
  );
}
