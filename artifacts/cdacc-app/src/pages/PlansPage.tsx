import { useState } from "react";
import { Link } from "wouter";
import { useListPlans, getListPlansQueryKey } from "@workspace/api-client-react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, FileText, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700",
  trainer_review: "bg-blue-100 text-blue-700",
  hod_review: "bg-yellow-100 text-yellow-700",
  iqa_review: "bg-orange-100 text-orange-700",
  approved: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
};

const statusLabels: Record<string, string> = {
  draft: "Draft",
  trainer_review: "Trainer Review",
  hod_review: "HOD Review",
  iqa_review: "IQA Review",
  approved: "Approved",
  rejected: "Rejected",
};

export default function PlansPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: plans, isLoading } = useListPlans(undefined, {
    query: { queryKey: getListPlansQueryKey() },
  });

  const filtered = (plans ?? []).filter((p) => {
    const matchSearch = search === "" ||
      p.unitTitle.toLowerCase().includes(search.toLowerCase()) ||
      (p.unitCode?.toLowerCase().includes(search.toLowerCase()) ?? false);
    const matchStatus = statusFilter === "all" || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <AppLayout
      title="Learning Plans"
      actions={
        <Link href="/plans/new">
          <Button size="sm" className="gap-2" data-testid="btn-new-plan">
            <Plus className="w-4 h-4" />
            New Plan
          </Button>
        </Link>
      }
    >
      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search plans..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-search"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44" data-testid="select-status">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="trainer_review">Trainer Review</SelectItem>
            <SelectItem value="hod_review">HOD Review</SelectItem>
            <SelectItem value="iqa_review">IQA Review</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Plans List */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center" data-testid="text-no-plans">
            <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium text-foreground mb-1">
              {search || statusFilter !== "all" ? "No matching plans" : "No plans yet"}
            </p>
            <p className="text-muted-foreground text-sm mb-4">
              {search || statusFilter !== "all"
                ? "Try adjusting your search or filter"
                : "Create your first AI-powered learning plan"}
            </p>
            {!search && statusFilter === "all" && (
              <Link href="/plans/new">
                <Button className="gap-2" data-testid="btn-create-first-plan">
                  <Plus className="w-4 h-4" /> Create Plan
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((plan) => (
            <Link
              key={plan.id}
              href={`/plans/${plan.id}`}
              data-testid={`plan-card-${plan.id}`}
              className="flex items-center justify-between p-4 bg-card border border-border rounded-lg hover:border-primary/50 hover:shadow-sm transition-all no-underline"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <FileText className="w-4 h-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-foreground truncate" data-testid={`plan-title-${plan.id}`}>
                    {plan.unitTitle}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {[plan.unitCode, plan.level, plan.trainerName].filter(Boolean).join(" · ")}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {plan.numberOfSessions} sessions · {plan.deliveryMode ?? "—"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                <span
                  className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColors[plan.status] ?? "bg-gray-100 text-gray-700"}`}
                  data-testid={`plan-status-${plan.id}`}
                >
                  {statusLabels[plan.status] ?? plan.status}
                </span>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
