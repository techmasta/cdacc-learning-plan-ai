import { useState } from "react";
import { useLocation } from "wouter";
import {
  useUpdateSessionRow, useDeleteSessionRow, useRegenerateSession, getGetPlanQueryKey,
  useGenerateSessionPlan, useGetSessionPlan, getGetSessionPlanQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { RefreshCw, Trash2, Save, X, Plus, FileText, Loader2, Zap } from "lucide-react";
import { useCreateSessionRow } from "@workspace/api-client-react";

interface SessionRow {
  id: number;
  planId: number;
  weekNumber: number;
  sessionNumber: number;
  topic?: string | null;
  subtopic?: string | null;
  learningOutcome?: string | null;
  trainerActivity?: string | null;
  traineeActivity?: string | null;
  resources?: string | null;
  assessmentMethod?: string | null;
  duration?: string | null;
  performanceCriteria?: string | null;
  evidenceRequired?: string | null;
  deliveryMode?: string | null;
  practicalExercise?: string | null;
  reflection?: string | null;
  notes?: string | null;
  isLocked?: boolean;
}

const COLUMNS = [
  { key: "weekNumber", label: "Wk", width: "w-10", editable: false },
  { key: "sessionNumber", label: "Sess", width: "w-10", editable: false },
  { key: "topic", label: "Topic", width: "w-40", editable: true },
  { key: "subtopic", label: "Sub-topic", width: "w-36", editable: true },
  { key: "learningOutcome", label: "Learning Outcome", width: "w-48", editable: true },
  { key: "trainerActivity", label: "Trainer Activity", width: "w-44", editable: true },
  { key: "traineeActivity", label: "Trainee Activity", width: "w-44", editable: true },
  { key: "resources", label: "Resources", width: "w-36", editable: true },
  { key: "assessmentMethod", label: "Assessment", width: "w-36", editable: true },
  { key: "duration", label: "Duration", width: "w-24", editable: true },
  { key: "performanceCriteria", label: "Perf. Criteria", width: "w-44", editable: true },
  { key: "deliveryMode", label: "Mode", width: "w-24", editable: true },
];

interface EditingCell {
  sessionId: number;
  field: string;
  value: string;
}

interface SessionTableProps {
  planId: number;
  sessions: SessionRow[];
  planStatus: string;
}

interface GenerateDialogProps {
  planId: number;
  session: SessionRow;
  open: boolean;
  onClose: () => void;
}

function GenerateSessionPlanDialog({ planId, session, open, onClose }: GenerateDialogProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [duration, setDuration] = useState(session.duration ?? "2 hours");
  const [venue, setVenue] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  const generate = useGenerateSessionPlan({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: getGetSessionPlanQueryKey(planId, session.id) });
        toast({ title: "Session plan generated!" });
        onClose();
        setLocation(`/session-plans/${data.id}`);
      },
      onError: () => toast({ title: "Generation failed", variant: "destructive" }),
    },
  });

  function handleGenerate() {
    generate.mutate({
      id: planId,
      sessionId: session.id,
      data: {
        duration: duration || undefined,
        venue: venue || undefined,
        scheduledDate: scheduledDate || undefined,
        scheduledStartTime: startTime || undefined,
        scheduledEndTime: endTime || undefined,
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-sm flex items-center gap-2">
            <Zap className="w-4 h-4 text-primary" />
            Generate Session Plan
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Week {session.weekNumber} / Session {session.sessionNumber}: <span className="text-foreground font-medium">{session.topic ?? "Untitled"}</span>
          </p>
        </DialogHeader>
        <div className="space-y-3 py-1">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Session Duration</label>
            <Input
              placeholder="e.g. 2 hours, 4 hours"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Venue (optional)</label>
            <Input placeholder="e.g. Workshop A, Lab 3" value={venue} onChange={(e) => setVenue(e.target.value)} className="text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Scheduled Date (optional)</label>
              <Input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="text-sm" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Time (optional)</label>
              <div className="flex gap-1 items-center">
                <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="text-sm w-full" />
              </div>
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" size="sm" onClick={onClose} disabled={generate.isPending}>Cancel</Button>
          <Button size="sm" className="gap-2" onClick={handleGenerate} disabled={generate.isPending}>
            {generate.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating…</> : <><Zap className="w-4 h-4" /> Generate</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SessionPlanBadge({ planId, sessionId }: { planId: number; sessionId: number }) {
  const [, setLocation] = useLocation();
  const { data: sp } = useGetSessionPlan(planId, sessionId, {
    query: {
      queryKey: getGetSessionPlanQueryKey(planId, sessionId),
      retry: false,
    },
  });

  if (!sp) return null;

  return (
    <Badge
      variant="outline"
      className="text-[10px] cursor-pointer border-primary/40 text-primary hover:bg-primary/10 whitespace-nowrap"
      onClick={() => setLocation(`/session-plans/${sp.id}`)}
    >
      <FileText className="w-2.5 h-2.5 mr-1" />
      {sp.status === "approved" ? "Approved Plan" : "Session Plan"}
    </Badge>
  );
}

export default function SessionTable({ planId, sessions, planStatus }: SessionTableProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [editing, setEditing] = useState<EditingCell | null>(null);
  const [regeneratingId, setRegeneratingId] = useState<number | null>(null);
  const [generateDialogSession, setGenerateDialogSession] = useState<SessionRow | null>(null);

  const canEdit = planStatus === "draft" || planStatus === "trainer_review";

  const updateSession = useUpdateSessionRow({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetPlanQueryKey(planId) }),
    },
  });

  const deleteSession = useDeleteSessionRow({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPlanQueryKey(planId) });
        toast({ title: "Session deleted" });
      },
    },
  });

  const regenerateSession = useRegenerateSession({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPlanQueryKey(planId) });
        setRegeneratingId(null);
        toast({ title: "Session regenerated" });
      },
      onError: () => {
        setRegeneratingId(null);
        toast({ title: "Regeneration failed", variant: "destructive" });
      },
    },
  });

  const createSession = useCreateSessionRow({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetPlanQueryKey(planId) }),
    },
  });

  function startEdit(sessionId: number, field: string, value: string) {
    if (!canEdit) return;
    setEditing({ sessionId, field, value });
  }

  function saveEdit() {
    if (!editing) return;
    updateSession.mutate({
      id: planId,
      sessionId: editing.sessionId,
      data: { [editing.field]: editing.value || null },
    });
    setEditing(null);
  }

  function handleRegen(session: SessionRow) {
    setRegeneratingId(session.id);
    regenerateSession.mutate({ id: planId, sessionId: session.id });
  }

  function handleAddRow() {
    const maxSession = sessions.reduce((max, s) => Math.max(max, s.sessionNumber), 0);
    const maxWeek = sessions.reduce((max, s) => Math.max(max, s.weekNumber), 0);
    createSession.mutate({
      id: planId,
      data: {
        weekNumber: maxWeek + 1,
        sessionNumber: maxSession + 1,
        topic: "New Session",
      },
    });
  }

  if (sessions.length === 0) {
    return (
      <div className="text-center py-16 border border-dashed border-border rounded-lg">
        <p className="text-muted-foreground text-sm mb-3">No sessions yet.</p>
        <p className="text-xs text-muted-foreground mb-4">Use the Generate button to create sessions with AI, or add them manually.</p>
        {canEdit && (
          <Button size="sm" onClick={handleAddRow} className="gap-2" data-testid="btn-add-session">
            <Plus className="w-4 h-4" /> Add Session
          </Button>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-3">
        <p className="text-sm text-muted-foreground">{sessions.length} session{sessions.length !== 1 ? "s" : ""}</p>
        {canEdit && (
          <Button size="sm" variant="outline" onClick={handleAddRow} className="gap-2" data-testid="btn-add-session">
            <Plus className="w-4 h-4" /> Add Row
          </Button>
        )}
      </div>

      <div className="border border-border rounded-lg overflow-auto">
        <table className="w-full text-xs" data-testid="session-table">
          <thead>
            <tr className="bg-muted/60">
              {COLUMNS.map((col) => (
                <th key={col.key} className={`px-2 py-2 text-left font-semibold text-muted-foreground border-b border-border ${col.width} whitespace-nowrap`}>
                  {col.label}
                </th>
              ))}
              <th className="px-2 py-2 text-left font-semibold text-muted-foreground border-b border-border w-28 whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((session) => (
              <tr key={session.id} data-testid={`session-row-${session.id}`} className="border-b border-border hover:bg-muted/30 group">
                {COLUMNS.map((col) => {
                  const rawValue = session[col.key as keyof SessionRow];
                  const displayValue = rawValue !== null && rawValue !== undefined ? String(rawValue) : "";
                  const isEditingThis = editing?.sessionId === session.id && editing?.field === col.key;

                  return (
                    <td
                      key={col.key}
                      className={`px-2 py-1.5 align-top ${col.width} max-w-xs`}
                      onClick={() => col.editable && startEdit(session.id, col.key, displayValue)}
                      data-testid={`cell-${session.id}-${col.key}`}
                    >
                      {isEditingThis ? (
                        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                          <Textarea
                            value={editing.value}
                            onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                            className="text-xs min-h-[60px] p-1"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && e.ctrlKey) saveEdit();
                              if (e.key === "Escape") setEditing(null);
                            }}
                          />
                          <div className="flex flex-col gap-1">
                            <Button size="icon" className="h-6 w-6" onClick={saveEdit}><Save className="w-3 h-3" /></Button>
                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => setEditing(null)}><X className="w-3 h-3" /></Button>
                          </div>
                        </div>
                      ) : (
                        <p className={`leading-relaxed whitespace-pre-wrap ${col.editable && canEdit ? "cursor-text hover:bg-accent/50 rounded px-1 -mx-1" : ""}`}>
                          {displayValue || (col.editable ? <span className="text-muted-foreground/50 italic">—</span> : displayValue)}
                        </p>
                      )}
                    </td>
                  );
                })}
                <td className="px-2 py-1.5 align-top w-28">
                  <div className="flex flex-col gap-1.5">
                    {/* Session Plan badge if one exists */}
                    <SessionPlanBadge planId={planId} sessionId={session.id} />
                    {/* Action buttons */}
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-6 w-6 border-primary/40 text-primary hover:bg-primary/10"
                        onClick={() => setGenerateDialogSession(session)}
                        title="Generate detailed session plan"
                        data-testid={`btn-generate-sp-${session.id}`}
                      >
                        <FileText className="w-3 h-3" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6"
                        onClick={() => handleRegen(session)}
                        disabled={regeneratingId === session.id}
                        title="Regenerate session row with AI"
                        data-testid={`btn-regen-${session.id}`}
                      >
                        <RefreshCw className={`w-3 h-3 ${regeneratingId === session.id ? "animate-spin" : ""}`} />
                      </Button>
                      {canEdit && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6 text-destructive hover:text-destructive"
                          onClick={() => deleteSession.mutate({ id: planId, sessionId: session.id })}
                          title="Delete session"
                          data-testid={`btn-delete-session-${session.id}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {generateDialogSession && (
        <GenerateSessionPlanDialog
          planId={planId}
          session={generateDialogSession}
          open={true}
          onClose={() => setGenerateDialogSession(null)}
        />
      )}
    </div>
  );
}
