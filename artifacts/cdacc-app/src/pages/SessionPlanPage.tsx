import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useAuth } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { useGetSessionPlanById, useUpdateSessionPlan, useRegenerateSessionPlanSection, getGetSessionPlanByIdQueryKey } from "@workspace/api-client-react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Download, RefreshCw, Lock, Unlock, CheckCircle2, Loader2, ChevronDown, ChevronRight, Edit3, Save, X } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

const SECTION_LABELS: Record<string, string> = {
  bridge_in: "A. Bridge In / Introduction",
  learning_outcomes: "B. Learning Outcomes",
  resources: "C. Resources",
  safety_requirements: "D. Safety Requirements",
  pre_assessment: "E. Pre-Assessment",
  participatory_stages: "F. Participatory Learning Activities",
  post_assessment: "G. Post-Assessment",
  summary: "H. Summary",
  reflection_prompts: "I. Trainer Reflection Prompts",
};

const REGENERABLE_SECTIONS = ["bridge_in", "pre_assessment", "participatory_stages", "post_assessment", "summary", "reflection_prompts"];

interface StageRowProps {
  stage: {
    title: string;
    duration: string;
    trainerActivity: string;
    traineeActivity: string;
    teachingMethod: string;
    learningCheck: string;
    notes?: string | null;
  };
}

function StageRow({ stage }: StageRowProps) {
  return (
    <div className="border border-border rounded-lg overflow-hidden mb-3">
      <div className="flex items-center gap-3 px-4 py-2.5 bg-primary/5 border-b border-border">
        <span className="font-semibold text-sm text-primary">{stage.title}</span>
        <Badge variant="outline" className="text-xs ml-auto">{stage.duration}</Badge>
        {stage.teachingMethod && <Badge variant="secondary" className="text-xs">{stage.teachingMethod}</Badge>}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0 divide-y md:divide-y-0 md:divide-x divide-border">
        <div className="p-3">
          <p className="text-xs font-medium text-muted-foreground mb-1">Trainer Activity</p>
          <p className="text-sm leading-relaxed text-foreground">{stage.trainerActivity}</p>
        </div>
        <div className="p-3">
          <p className="text-xs font-medium text-muted-foreground mb-1">Trainee Activity</p>
          <p className="text-sm leading-relaxed text-foreground">{stage.traineeActivity}</p>
        </div>
      </div>
      {stage.learningCheck && (
        <div className="px-4 py-2 bg-muted/30 border-t border-border">
          <p className="text-xs font-medium text-muted-foreground">Learning Check: <span className="text-foreground font-normal">{stage.learningCheck}</span></p>
        </div>
      )}
    </div>
  );
}

interface SectionCardProps {
  sectionKey: string;
  content: unknown;
  canRegenerate: boolean;
  onRegenerate: (section: string) => void;
  regenerating: string | null;
  isApproved: boolean;
}

function SectionCard({ sectionKey, content, canRegenerate, onRegenerate, regenerating, isApproved }: SectionCardProps) {
  const [open, setOpen] = useState(true);
  const label = SECTION_LABELS[sectionKey] ?? sectionKey;
  const isRegenerating = regenerating === sectionKey;

  return (
    <Card className="mb-4">
      <CardHeader className="py-3 px-4 cursor-pointer select-none" onClick={() => setOpen(!open)}>
        <div className="flex items-center gap-2">
          {open ? <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" /> : <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
          <CardTitle className="text-sm font-semibold text-foreground">{label}</CardTitle>
          <div className="ml-auto flex items-center gap-2">
            {canRegenerate && !isApproved && (
              <Button
                size="sm"
                variant="ghost"
                className="h-7 gap-1.5 text-xs"
                disabled={isRegenerating}
                onClick={(e) => { e.stopPropagation(); onRegenerate(sectionKey); }}
              >
                {isRegenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                Regenerate
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      {open && (
        <CardContent className="pt-0 px-4 pb-4">
          <SectionContent sectionKey={sectionKey} content={content} />
        </CardContent>
      )}
    </Card>
  );
}

function SectionContent({ sectionKey, content }: { sectionKey: string; content: unknown }) {
  if (sectionKey === "bridge_in" && content && typeof content === "object") {
    const b = content as { attentionGrabber?: string; scenario?: string; priorKnowledgeActivity?: string };
    return (
      <div className="space-y-3">
        {b.attentionGrabber && <FieldBlock label="Attention Grabber" text={b.attentionGrabber} />}
        {b.scenario && <FieldBlock label="Scenario" text={b.scenario} />}
        {b.priorKnowledgeActivity && <FieldBlock label="Prior Knowledge Activity" text={b.priorKnowledgeActivity} />}
      </div>
    );
  }
  if (sectionKey === "participatory_stages" && Array.isArray(content)) {
    if (content.length === 0) return <p className="text-sm text-muted-foreground italic">No stages generated.</p>;
    return <div>{(content as StageRowProps["stage"][]).map((stage, i) => <StageRow key={i} stage={stage} />)}</div>;
  }
  if (sectionKey === "summary" && content && typeof content === "object") {
    const s = content as { recap?: string; keyTakeaways?: string[]; assignment?: string; nextLessonPrep?: string };
    return (
      <div className="space-y-3">
        {s.recap && <FieldBlock label="Recap" text={s.recap} />}
        {s.keyTakeaways && s.keyTakeaways.length > 0 && (
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1.5">Key Takeaways</p>
            <ul className="space-y-1">{s.keyTakeaways.map((t, i) => <li key={i} className="flex gap-2 text-sm"><span className="text-primary mt-0.5">•</span><span>{t}</span></li>)}</ul>
          </div>
        )}
        {s.assignment && <FieldBlock label="Assignment" text={s.assignment} />}
        {s.nextLessonPrep && <FieldBlock label="Next Lesson Prep" text={s.nextLessonPrep} />}
      </div>
    );
  }
  if (Array.isArray(content)) {
    if (content.length === 0) return <p className="text-sm text-muted-foreground italic">None generated.</p>;
    return (
      <ul className="space-y-2">
        {(content as string[]).map((item, i) => (
          <li key={i} className="flex gap-2 text-sm">
            <span className="text-primary font-bold mt-0.5 flex-shrink-0">{i + 1}.</span>
            <span className="leading-relaxed">{item}</span>
          </li>
        ))}
      </ul>
    );
  }
  return <p className="text-sm text-muted-foreground italic">No content.</p>;
}

function FieldBlock({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <p className="text-xs font-semibold text-muted-foreground mb-1">{label}</p>
      <p className="text-sm leading-relaxed text-foreground">{text}</p>
    </div>
  );
}

export default function SessionPlanPage() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id);
  const { toast } = useToast();
  const { getToken } = useAuth();
  const queryClient = useQueryClient();

  const [downloading, setDownloading] = useState(false);
  const [regenerating, setRegenerating] = useState<string | null>(null);

  const { data: sp, isLoading } = useGetSessionPlanById(id, {
    query: { queryKey: getGetSessionPlanByIdQueryKey(id) },
  });

  const updatePlan = useUpdateSessionPlan({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetSessionPlanByIdQueryKey(id) }),
    },
  });

  const regenSection = useRegenerateSessionPlanSection({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSessionPlanByIdQueryKey(id) });
        setRegenerating(null);
        toast({ title: "Section regenerated" });
      },
      onError: () => {
        setRegenerating(null);
        toast({ title: "Regeneration failed", variant: "destructive" });
      },
    },
  });

  async function handleDownload() {
    setDownloading(true);
    try {
      const token = await getToken();
      const res = await fetch(`/api/session-plans/${id}/download`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const match = disposition.match(/filename="([^"]+)"/);
      a.href = url;
      a.download = match?.[1] ?? `session-plan-${id}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({ title: "Session plan downloaded" });
    } catch {
      toast({ title: "Download failed", variant: "destructive" });
    } finally {
      setDownloading(false);
    }
  }

  function handleRegenerate(section: string) {
    setRegenerating(section);
    regenSection.mutate({ id, data: { section: section as "bridge_in" | "pre_assessment" | "participatory_stages" | "post_assessment" | "summary" | "reflection_prompts" } });
  }

  function handleToggleApprove() {
    if (!sp) return;
    const newStatus = sp.status === "approved" ? "draft" : "approved";
    updatePlan.mutate({ id, data: { status: newStatus as "draft" | "approved" } });
    toast({ title: newStatus === "approved" ? "Session plan approved" : "Session plan returned to draft" });
  }

  if (isLoading) {
    return (
      <AppLayout title="Session Plan">
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AppLayout>
    );
  }

  if (!sp) {
    return (
      <AppLayout title="Not Found">
        <div className="text-center py-20">
          <p className="text-muted-foreground">Session plan not found</p>
          <Link href="/plans"><Button className="mt-4">Back to Plans</Button></Link>
        </div>
      </AppLayout>
    );
  }

  const content = sp.content ?? {};
  const isApproved = sp.status === "approved";

  return (
    <AppLayout
      title="Session Plan"
      actions={
        <div className="flex items-center gap-2">
          <Link href={`/plans/${sp.planId}`}>
            <Button variant="outline" size="sm" className="gap-2">
              <ArrowLeft className="w-4 h-4" /> Back to Plan
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={handleDownload}
            disabled={downloading}
          >
            {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Download DOCX
          </Button>
          <Button
            size="sm"
            className={cn("gap-2", isApproved ? "bg-green-600 hover:bg-green-700" : "")}
            onClick={handleToggleApprove}
            variant={isApproved ? "default" : "outline"}
          >
            {isApproved ? <><Lock className="w-4 h-4" /> Approved</> : <><CheckCircle2 className="w-4 h-4" /> Approve</>}
          </Button>
        </div>
      }
    >
      {/* Meta header */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        {[
          { label: "Date", value: sp.scheduledDate ?? "—" },
          { label: "Time", value: sp.scheduledStartTime && sp.scheduledEndTime ? `${sp.scheduledStartTime} – ${sp.scheduledEndTime}` : "—" },
          { label: "Duration", value: sp.duration ?? "—" },
          { label: "Venue", value: sp.venue ?? "—" },
        ].map(({ label, value }) => (
          <div key={label} className="bg-card border border-border rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-1">{label}</p>
            <p className="text-sm font-medium text-foreground truncate">{value}</p>
          </div>
        ))}
      </div>

      {isApproved && (
        <div className="mb-5 p-3 bg-green-50 border border-green-200 rounded-xl flex items-center gap-3">
          <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
          <p className="text-sm text-green-800 font-medium">This session plan is approved — sections are locked from regeneration.</p>
        </div>
      )}

      {/* Section cards */}
      {Object.entries(SECTION_LABELS).map(([key]) => {
        const sectionContent = (content as Record<string, unknown>)[key];
        if (!sectionContent) return null;
        return (
          <SectionCard
            key={key}
            sectionKey={key}
            content={sectionContent}
            canRegenerate={REGENERABLE_SECTIONS.includes(key)}
            onRegenerate={handleRegenerate}
            regenerating={regenerating}
            isApproved={isApproved}
          />
        );
      })}
    </AppLayout>
  );
}
