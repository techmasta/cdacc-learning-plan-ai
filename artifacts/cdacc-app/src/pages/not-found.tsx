import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <p className="text-6xl font-bold text-muted-foreground mb-4">404</p>
        <h1 className="text-xl font-semibold text-foreground mb-2">Page not found</h1>
        <p className="text-muted-foreground mb-6">This page doesn&apos;t exist.</p>
        <Link href="/">
          <Button className="gap-2">
            <Home className="w-4 h-4" /> Go Home
          </Button>
        </Link>
      </div>
    </div>
  );
}
