import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Zap, Shield, CheckCircle, BookOpen, Users } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-primary-foreground">
                <path d="M12 2L3 7v10l9 5 9-5V7L12 2z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
                <circle cx="12" cy="12" r="3" fill="currentColor"/>
              </svg>
            </div>
            <span className="font-bold text-foreground">CDACC Learning Plan AI</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/sign-in">
              <Button variant="ghost" data-testid="btn-sign-in">Sign In</Button>
            </Link>
            <Link href="/sign-up">
              <Button data-testid="btn-sign-up">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 pt-20 pb-16 text-center">
        <Badge variant="secondary" className="mb-4">CDACC / CBET Compliant</Badge>
        <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6 leading-tight">
          AI-Powered Learning Plans<br />
          <span className="text-primary">for Kenyan TVET Trainers</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
          Generate, review, and approve CDACC-aligned learning and session plans in minutes.
          Streamline your curriculum development with intelligent AI assistance.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/sign-up">
            <Button size="lg" className="gap-2" data-testid="hero-btn-get-started">
              <Zap className="w-4 h-4" />
              Start for Free
            </Button>
          </Link>
          <Link href="/sign-in">
            <Button variant="outline" size="lg" data-testid="hero-btn-sign-in">Sign In</Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 pb-20">
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: Zap,
              title: "AI-Generated Plans",
              desc: "Generate complete CDACC-aligned session and learning plans instantly using GPT-4o, guided by your unit details and uploaded documents.",
            },
            {
              icon: Shield,
              title: "Approval Workflow",
              desc: "Built-in multi-stage approval workflow: Trainer → HOD → IQA. Track status, add comments, and sign off digitally.",
            },
            {
              icon: FileText,
              title: "Document Library (RAG)",
              desc: "Upload CDACC standards, curricula, and guidelines. AI references them when generating plans to ensure compliance.",
            },
            {
              icon: BookOpen,
              title: "CBET Standards",
              desc: "Every plan is structured around CBET performance criteria, evidence requirements, and competency-based learning outcomes.",
            },
            {
              icon: Users,
              title: "Multi-Institution",
              desc: "Manage multiple institutions and departments. Role-based access for admins, trainers, reviewers, and HODs.",
            },
            {
              icon: CheckCircle,
              title: "PDF / DOCX Export",
              desc: "Export professional learning plans to PDF or Word format, ready for submission to CDACC or institutional records.",
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-card border border-border rounded-xl p-6">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 text-center">
        <p className="text-sm text-muted-foreground">
          © {new Date().getFullYear()} CDACC Learning Plan AI — Built for Kenya TVET Trainers
        </p>
      </footer>
    </div>
  );
}
