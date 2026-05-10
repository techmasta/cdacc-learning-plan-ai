import { useListTemplates, useDeleteTemplate, getListTemplatesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { BookOpen, Trash2, Star } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function TemplatesPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: templates, isLoading } = useListTemplates(undefined, {
    query: { queryKey: getListTemplatesQueryKey() },
  });

  const deleteTemplate = useDeleteTemplate({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTemplatesQueryKey() });
        toast({ title: "Template deleted" });
      },
    },
  });

  return (
    <AppLayout title="Templates">
      <div className="mb-4">
        <p className="text-sm text-muted-foreground">
          Plan templates define the structure and columns used when creating learning and session plans.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
        </div>
      ) : !templates || templates.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center" data-testid="text-no-templates">
            <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="font-medium text-foreground mb-1">No templates yet</p>
            <p className="text-sm text-muted-foreground">Templates will appear here once created by an administrator</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {templates.map((t) => (
            <div
              key={t.id}
              data-testid={`template-row-${t.id}`}
              className="flex items-center justify-between p-4 bg-card border border-border rounded-lg"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm text-foreground">{t.name}</p>
                    {t.isDefault && (
                      <Badge variant="secondary" className="text-xs gap-1">
                        <Star className="w-3 h-3" /> Default
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {t.type === "learning_plan" ? "Learning Plan" : "Session Plan"}
                    {t.sector && ` · ${t.sector}`}
                  </p>
                </div>
              </div>
              {!t.isDefault && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-destructive hover:text-destructive h-8 w-8"
                  onClick={() => deleteTemplate.mutate({ id: t.id })}
                  data-testid={`btn-delete-template-${t.id}`}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
