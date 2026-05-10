import { Link, useLocation } from "wouter";
import { FileText, Download, ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useListSessionRows, useGetSessionPlan, getGetSessionPlanQueryKey, getListSessionRowsQueryKey } from "@workspace/api-client-react";
import type { SessionRow } from "@workspace/api-client-react";

function SessionNavItem({ planId, row }: { planId: number; row: SessionRow }) {
  const [location] = useLocation();

  const { data: sp } = useGetSessionPlan(planId, row.id, {
    query: {
      queryKey: getGetSessionPlanQueryKey(planId, row.id),
      retry: false,
    },
  });

  if (!sp) return null;

  const label = `W${row.weekNumber}/S${row.sessionNumber}${row.topic ? ` – ${row.topic}` : ""}`;
  const href = `/session-plans/${sp.id}`;
  const isActive = location === href;
  const downloadUrl = `/api/session-plans/${sp.id}/download`;

  return (
    <div
      className={cn(
        "flex items-center gap-1 pl-7 pr-2 py-1.5 rounded-md text-xs transition-colors group",
        isActive
          ? "bg-sidebar-primary/20 text-sidebar-primary-foreground"
          : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent"
      )}
    >
      <FileText className="w-3 h-3 flex-shrink-0 opacity-60" />
      <Link
        href={href}
        className="flex-1 truncate no-underline text-inherit leading-tight"
        title={label}
      >
        {label}
      </Link>
      <a
        href={downloadUrl}
        download
        onClick={(e) => e.stopPropagation()}
        title="Download DOCX"
        className="opacity-0 group-hover:opacity-100 transition-opacity ml-1 text-muted-foreground hover:text-primary"
      >
        <Download className="w-3 h-3" />
      </a>
    </div>
  );
}

function AllSessionItems({ planId, rows }: { planId: number; rows: SessionRow[] }) {
  return (
    <>
      {rows.map((row) => (
        <SessionNavItem key={row.id} planId={planId} row={row} />
      ))}
    </>
  );
}

export default function PlanSessionsNav({ planId }: { planId: number }) {
  const [open, setOpen] = useState(true);
  const { data: rows = [] } = useListSessionRows(planId, {
    query: { queryKey: getListSessionRowsQueryKey(planId), retry: false },
  });

  if (rows.length === 0) return null;

  return (
    <div className="mt-1">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 w-full px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-sidebar-foreground transition-colors rounded-md hover:bg-sidebar-accent"
      >
        {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        <span className="uppercase tracking-wide">Session Plans</span>
      </button>

      {open && (
        <div className="mt-0.5 space-y-0.5">
          <AllSessionItems planId={planId} rows={rows} />
        </div>
      )}
    </div>
  );
}
