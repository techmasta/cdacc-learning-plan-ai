import { useState } from "react";
import { useGetTimetable, useUpsertTimetable, useGetTimetableSchedule, getGetTimetableQueryKey, getGetTimetableScheduleQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Calendar, Clock, Plus, Trash2, Save, RefreshCw } from "lucide-react";

interface TeachingSlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  venue?: string | null;
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_COLORS = [
  "bg-rose-100 text-rose-700 border-rose-200",
  "bg-blue-100 text-blue-700 border-blue-200",
  "bg-indigo-100 text-indigo-700 border-indigo-200",
  "bg-emerald-100 text-emerald-700 border-emerald-200",
  "bg-violet-100 text-violet-700 border-violet-200",
  "bg-amber-100 text-amber-700 border-amber-200",
  "bg-pink-100 text-pink-700 border-pink-200",
];

interface TimetableTabProps {
  planId: number;
}

export default function TimetableTab({ planId }: TimetableTabProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: timetable, isLoading } = useGetTimetable(planId, {
    query: {
      queryKey: getGetTimetableQueryKey(planId),
      retry: false,
    },
  });

  const { data: schedule, isLoading: scheduleLoading } = useGetTimetableSchedule(planId, {
    query: {
      queryKey: getGetTimetableScheduleQueryKey(planId),
      retry: false,
    },
  });

  const upsert = useUpsertTimetable({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTimetableQueryKey(planId) });
        queryClient.invalidateQueries({ queryKey: getGetTimetableScheduleQueryKey(planId) });
        toast({ title: "Timetable saved" });
      },
      onError: () => toast({ title: "Save failed", variant: "destructive" }),
    },
  });

  const [termStartDate, setTermStartDate] = useState("");
  const [termEndDate, setTermEndDate] = useState("");
  const [slots, setSlots] = useState<TeachingSlot[]>([]);
  const [holidays, setHolidays] = useState<string[]>([]);
  const [newHoliday, setNewHoliday] = useState("");
  const [initialized, setInitialized] = useState(false);
  const [notes, setNotes] = useState("");

  if (!initialized && timetable && !isLoading) {
    setTermStartDate(timetable.termStartDate ?? "");
    setTermEndDate(timetable.termEndDate ?? "");
    setSlots((timetable.teachingSlots ?? []) as TeachingSlot[]);
    setHolidays((timetable.holidays ?? []) as string[]);
    setNotes(timetable.notes ?? "");
    setInitialized(true);
  }

  function addSlot() {
    setSlots([...slots, { dayOfWeek: 1, startTime: "08:00", endTime: "10:00", venue: "" }]);
  }

  function removeSlot(i: number) {
    setSlots(slots.filter((_, idx) => idx !== i));
  }

  function updateSlot(i: number, field: keyof TeachingSlot, value: string | number) {
    setSlots(slots.map((s, idx) => idx === i ? { ...s, [field]: value } : s));
  }

  function addHoliday() {
    if (!newHoliday) return;
    if (!holidays.includes(newHoliday)) setHolidays([...holidays, newHoliday].sort());
    setNewHoliday("");
  }

  function save() {
    upsert.mutate({
      id: planId,
      data: {
        termStartDate: termStartDate || undefined,
        termEndDate: termEndDate || undefined,
        teachingSlots: slots,
        holidays,
        notes: notes || undefined,
      },
    });
  }

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-32 w-full" /><Skeleton className="h-48 w-full" /></div>;
  }

  return (
    <div className="space-y-5">
      {/* Term Dates */}
      <Card>
        <CardHeader className="py-3 px-4">
          <CardTitle className="text-sm flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            Term Dates
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Term Start Date</label>
              <Input type="date" value={termStartDate} onChange={(e) => setTermStartDate(e.target.value)} className="text-sm" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Term End Date</label>
              <Input type="date" value={termEndDate} onChange={(e) => setTermEndDate(e.target.value)} className="text-sm" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Teaching Slots */}
      <Card>
        <CardHeader className="py-3 px-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              Teaching Slots
            </CardTitle>
            <Button size="sm" variant="outline" className="h-7 gap-1.5 text-xs" onClick={addSlot}>
              <Plus className="w-3 h-3" /> Add Slot
            </Button>
          </div>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-3">
          {slots.length === 0 && (
            <p className="text-sm text-muted-foreground italic text-center py-4">No teaching slots yet — add a slot to define your weekly schedule.</p>
          )}
          {slots.map((slot, i) => (
            <div key={i} className="flex items-center gap-2 p-3 border border-border rounded-lg bg-muted/30">
              <select
                className="h-8 text-xs rounded border border-border bg-background px-2 cursor-pointer"
                value={slot.dayOfWeek}
                onChange={(e) => updateSlot(i, "dayOfWeek", parseInt(e.target.value))}
              >
                {DAY_NAMES.map((d, idx) => <option key={idx} value={idx}>{d}</option>)}
              </select>
              <Input
                type="time"
                value={slot.startTime}
                onChange={(e) => updateSlot(i, "startTime", e.target.value)}
                className="h-8 text-xs w-28"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="time"
                value={slot.endTime}
                onChange={(e) => updateSlot(i, "endTime", e.target.value)}
                className="h-8 text-xs w-28"
              />
              <Input
                placeholder="Venue (optional)"
                value={slot.venue ?? ""}
                onChange={(e) => updateSlot(i, "venue", e.target.value)}
                className="h-8 text-xs flex-1"
              />
              <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive flex-shrink-0" onClick={() => removeSlot(i)}>
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Holidays */}
      <Card>
        <CardHeader className="py-3 px-4">
          <CardTitle className="text-sm">Holidays / Excluded Dates</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-3">
          <div className="flex gap-2">
            <Input type="date" value={newHoliday} onChange={(e) => setNewHoliday(e.target.value)} className="text-sm flex-1" />
            <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={addHoliday} disabled={!newHoliday}>
              <Plus className="w-3 h-3" /> Add
            </Button>
          </div>
          {holidays.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {holidays.map((d) => (
                <Badge key={d} variant="outline" className="gap-1.5 text-xs">
                  {d}
                  <button onClick={() => setHolidays(holidays.filter((h) => h !== d))} className="text-muted-foreground hover:text-destructive ml-0.5">×</button>
                </Badge>
              ))}
            </div>
          )}
          {holidays.length === 0 && <p className="text-xs text-muted-foreground italic">No holidays added</p>}
        </CardContent>
      </Card>

      {/* Save */}
      <div className="flex justify-end">
        <Button size="sm" className="gap-2" onClick={save} disabled={upsert.isPending}>
          <Save className="w-4 h-4" />
          {upsert.isPending ? "Saving…" : "Save Timetable"}
        </Button>
      </div>

      {/* Generated Schedule */}
      {schedule && schedule.sessions && schedule.sessions.length > 0 && (
        <Card>
          <CardHeader className="py-3 px-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">
                Generated Schedule
                <Badge className="ml-2 text-xs" variant="secondary">{schedule.totalSessions} sessions</Badge>
              </CardTitle>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 gap-1.5 text-xs"
                onClick={() => queryClient.invalidateQueries({ queryKey: getGetTimetableScheduleQueryKey(planId) })}
                disabled={scheduleLoading}
              >
                <RefreshCw className={`w-3 h-3 ${scheduleLoading ? "animate-spin" : ""}`} />
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="overflow-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-muted/60">
                    {["#", "Day", "Date", "Time", "Venue", "Topic"].map((h) => (
                      <th key={h} className="px-2 py-2 text-left font-semibold text-muted-foreground border-b border-border whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {schedule.sessions.map((s) => (
                    <tr key={s.sessionIndex} className="border-b border-border hover:bg-muted/30">
                      <td className="px-2 py-1.5 font-medium">{s.sessionIndex}</td>
                      <td className="px-2 py-1.5">
                        <Badge variant="outline" className={`text-xs ${DAY_COLORS[s.dayOfWeek] ?? ""}`}>{DAY_NAMES[s.dayOfWeek]}</Badge>
                      </td>
                      <td className="px-2 py-1.5 whitespace-nowrap">{s.date}</td>
                      <td className="px-2 py-1.5 whitespace-nowrap">{s.startTime} – {s.endTime}</td>
                      <td className="px-2 py-1.5 text-muted-foreground">{s.venue ?? "—"}</td>
                      <td className="px-2 py-1.5 max-w-xs">
                        <p className="truncate text-foreground">{s.topic ?? <span className="text-muted-foreground italic">Not assigned</span>}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {schedule && schedule.sessions && schedule.sessions.length === 0 && termStartDate && slots.length > 0 && (
        <div className="text-center py-8 border border-dashed border-border rounded-lg">
          <p className="text-sm text-muted-foreground">Save the timetable to compute the schedule for your sessions.</p>
        </div>
      )}

      {(!termStartDate || slots.length === 0) && (
        <div className="text-center py-10 border border-dashed border-border rounded-lg text-muted-foreground">
          <Calendar className="w-8 h-8 mx-auto mb-3 opacity-30" />
          <p className="text-sm font-medium">Set a term start date and at least one teaching slot to auto-generate the schedule.</p>
        </div>
      )}
    </div>
  );
}
