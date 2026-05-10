import { Link } from "wouter";
import { useGetDashboardStats, useGetRecentPlans, getGetDashboardStatsQueryKey, getGetRecentPlansQueryKey } from "@workspace/api-client-react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, CheckCircle, Clock, Plus, ChevronRight } from "lucide-react";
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

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats({
    query: { queryKey: getGetDashboardStatsQueryKey() },
  });
  const { data: recentPlans, isLoading: plansLoading } = useGetRecentPlans({
    query: { queryKey: getGetRecentPlansQueryKey() },
  });

  const statCards = [
    {
      label: "Total Plans",
      value: stats?.totalPlans ?? 0,
      icon: FileText,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "Approved",
      value: stats?.approvedPlans ?? 0,
      icon: CheckCircle,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      label: "Pending Review",
      value: stats?.awaitingReview ?? 0,
      icon: Clock,
      color: "text-yellow-600",
      bg: "bg-yellow-50",
    },
    {
      label: "Drafts",
      value: stats?.draftPlans ?? 0,
      icon: FileText,
      color: "text-gray-600",
      bg: "bg-gray-50",
    },
  ];

  return (
    <AppLayout
      title="Dashboard"
      actions={
        <Link href="/plans/new">
          <Button size="sm" className="gap-2" data-testid="btn-new-plan">
            <Plus className="w-4 h-4" />
            New Plan
          </Button>
        </Link>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <Card key={label} data-testid={`stat-${label.toLowerCase().replace(/ /g, "-")}`}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">{label}</p>
                  {statsLoading ? (
                    <Skeleton className="h-8 w-12" />
                  ) : (
                    <p className="text-2xl font-bold text-foreground">{value}</p>
                  )}
                </div>
                <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center`}>
                  <Icon className={`w-4 h-4 ${color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Plans */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base">Recent Plans</CardTitle>
          <Link href="/plans">
            <Button variant="ghost" size="sm" className="gap-1 text-xs" data-testid="btn-view-all-plans">
              View all <ChevronRight className="w-3 h-3" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {plansLoading ? (
            <div className="p-4 space-y-3">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : !recentPlans || recentPlans.length === 0 ? (
            <div className="py-12 text-center" data-testid="text-no-plans">
              <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">No plans yet</p>
              <Link href="/plans/new">
                <Button size="sm" className="mt-3 gap-2" data-testid="btn-create-first-plan">
                  <Plus className="w-4 h-4" /> Create your first plan
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recentPlans.slice(0, 8).map((plan) => (
                <Link
                  key={plan.id}
                  href={`/plans/${plan.id}`}
                  data-testid={`plan-row-${plan.id}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors no-underline"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm text-foreground truncate">{plan.unitTitle}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {plan.unitCode && `${plan.unitCode} · `}
                      {plan.level ?? ""}
                      {plan.trainerName && ` · ${plan.trainerName}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[plan.status] ?? "bg-gray-100 text-gray-700"}`}
                      data-testid={`status-${plan.id}`}
                    >
                      {statusLabels[plan.status] ?? plan.status}
                    </span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </AppLayout>
  );
}
