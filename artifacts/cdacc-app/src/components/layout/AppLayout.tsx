import { Link, useLocation } from "wouter";
import { UserButton } from "@clerk/react";
import {
  LayoutDashboard, FileText, BookOpen, Settings, FolderOpen, Menu, X, ChevronRight
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import PlanSessionsNav from "@/components/layout/PlanSessionsNav";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, "data-testid": "nav-dashboard" },
  { href: "/plans", label: "Learning Plans", icon: FileText, "data-testid": "nav-plans" },
  { href: "/documents", label: "Documents", icon: FolderOpen, "data-testid": "nav-documents" },
  { href: "/templates", label: "Templates", icon: BookOpen, "data-testid": "nav-templates" },
  { href: "/settings", label: "Settings", icon: Settings, "data-testid": "nav-settings" },
];

function SidebarContent({ onClose }: { onClose?: () => void }) {
  const [location] = useLocation();

  const planDetailMatch = location.match(/^\/plans\/(\d+)(?:\/.*)?$/);
  const currentPlanId = planDetailMatch ? parseInt(planDetailMatch[1]) : null;

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-sidebar-border">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
          <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-primary-foreground">
            <path d="M12 2L3 7v10l9 5 9-5V7L12 2z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
            <circle cx="12" cy="12" r="3" fill="currentColor"/>
          </svg>
        </div>
        <div className="min-w-0">
          <p className="font-bold text-sidebar-foreground text-sm leading-tight truncate">CDACC</p>
          <p className="text-xs text-muted-foreground truncate">Learning Plan AI</p>
        </div>
        {onClose && (
          <Button variant="ghost" size="icon" className="ml-auto -mr-2 lg:hidden" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <div className="space-y-1">
          {navItems.map(({ href, label, icon: Icon, "data-testid": testId }) => {
            const isActive = location === href || location.startsWith(href + "/");
            return (
              <div key={href}>
                <Link
                  href={href}
                  onClick={onClose}
                  data-testid={testId}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors group no-underline",
                    isActive
                      ? "bg-sidebar-primary text-sidebar-primary-foreground"
                      : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="flex-1">{label}</span>
                  {isActive && <ChevronRight className="w-3 h-3 opacity-60" />}
                </Link>
                {href === "/plans" && currentPlanId && (
                  <PlanSessionsNav planId={currentPlanId} />
                )}
              </div>
            );
          })}
        </div>
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-sidebar-border">
        <div className="flex items-center gap-3">
          <UserButton />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground truncate">Signed in</p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface AppLayoutProps {
  children: React.ReactNode;
  title?: string;
  actions?: React.ReactNode;
}

export default function AppLayout({ children, title, actions }: AppLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-sidebar border-r border-sidebar-border flex-shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-sidebar border-r border-sidebar-border shadow-xl">
            <SidebarContent onClose={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="h-14 border-b border-border bg-card flex items-center gap-4 px-4 lg:px-6 flex-shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen(true)}
            data-testid="btn-menu"
          >
            <Menu className="w-5 h-5" />
          </Button>
          {title && <h1 className="font-semibold text-foreground text-lg flex-1 truncate">{title}</h1>}
          {!title && <div className="flex-1" />}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
