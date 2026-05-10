import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { useCreatePlan, getListPlansQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Link } from "wouter";

const schema = z.object({
  unitTitle: z.string().min(2, "Unit title is required"),
  unitCode: z.string().optional(),
  level: z.string().optional(),
  trainerName: z.string().optional(),
  className: z.string().optional(),
  numberOfTrainees: z.coerce.number().int().positive().optional(),
  numberOfSessions: z.coerce.number().int().positive().optional(),
  sessionDuration: z.string().optional(),
  totalDuration: z.string().optional(),
  deliveryMode: z.string().optional(),
  dateOfPreparation: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function CreatePlan() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      unitTitle: "",
      unitCode: "",
      level: "",
      trainerName: "",
      className: "",
      numberOfSessions: 12,
      sessionDuration: "2 hours",
      totalDuration: "12 weeks",
      deliveryMode: "Face-to-face",
      dateOfPreparation: new Date().toISOString().split("T")[0],
    },
  });

  const createPlan = useCreatePlan({
    mutation: {
      onSuccess: (plan) => {
        queryClient.invalidateQueries({ queryKey: getListPlansQueryKey() });
        toast({ title: "Plan created successfully" });
        setLocation(`/plans/${plan.id}`);
      },
      onError: () => {
        toast({ title: "Failed to create plan", variant: "destructive" });
      },
    },
  });

  function onSubmit(data: FormData) {
    createPlan.mutate({
      data: {
        unitTitle: data.unitTitle,
        unitCode: data.unitCode ?? undefined,
        level: data.level ?? undefined,
        trainerName: data.trainerName ?? undefined,
        className: data.className ?? undefined,
        numberOfTrainees: data.numberOfTrainees ?? undefined,
        numberOfSessions: data.numberOfSessions ?? undefined,
        sessionDuration: data.sessionDuration ?? undefined,
        totalDuration: data.totalDuration ?? undefined,
        deliveryMode: data.deliveryMode ?? undefined,
        dateOfPreparation: data.dateOfPreparation ?? undefined,
      },
    });
  }

  return (
    <AppLayout
      title="New Learning Plan"
      actions={
        <Link href="/plans">
          <Button variant="outline" size="sm" className="gap-2">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
        </Link>
      }
    >
      <div className="max-w-2xl mx-auto">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Unit Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="unitTitle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Unit Title *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Automotive Electrical Systems" {...field} data-testid="input-unit-title" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="unitCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Unit Code</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. AES/AEL/4/2023" {...field} data-testid="input-unit-code" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="level"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Level</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-level">
                              <SelectValue placeholder="Select level" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {["TVET Level 2", "TVET Level 3", "TVET Level 4", "TVET Level 5", "TVET Level 6"].map(l => (
                              <SelectItem key={l} value={l}>{l}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Trainer & Class Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="trainerName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Trainer Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Your name" {...field} data-testid="input-trainer-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="className"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Class / Group</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Group A" {...field} data-testid="input-class-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="numberOfTrainees"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Number of Trainees</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="e.g. 25" {...field} data-testid="input-trainees" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Schedule & Delivery</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="numberOfSessions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Number of Sessions</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} data-testid="input-sessions" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="sessionDuration"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Session Duration</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. 2 hours" {...field} data-testid="input-session-duration" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="totalDuration"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Total Duration</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. 12 weeks" {...field} data-testid="input-total-duration" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="deliveryMode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Delivery Mode</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-delivery-mode">
                              <SelectValue placeholder="Select mode" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {["Face-to-face", "Online", "Blended", "Workshop", "Practical"].map(m => (
                              <SelectItem key={m} value={m}>{m}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="dateOfPreparation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date of Preparation</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-date-prep" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <div className="flex justify-end gap-3 pb-4">
              <Link href="/plans">
                <Button type="button" variant="outline" data-testid="btn-cancel">Cancel</Button>
              </Link>
              <Button type="submit" disabled={createPlan.isPending} data-testid="btn-submit-plan">
                {createPlan.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Create Plan
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </AppLayout>
  );
}
