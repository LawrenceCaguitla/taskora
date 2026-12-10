import Link from "next/link";
import {
  ArrowRight,
  CheckSquare,
  Layers,
  LayoutDashboard,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const FEATURES = [
  {
    icon: CheckSquare,
    title: "Personal Tasks",
    description:
      "A calm space for daily priorities, upcoming deadlines, and individual to-do items.",
  },
  {
    icon: Users,
    title: "Collaborative Groups",
    description:
      "Organize shared checklists and coordinate work across project teams and study groups.",
  },
  {
    icon: Layers,
    title: "Modular Workspace",
    description:
      "Structured dashboard layout built with reusable components and ready for future Supabase data.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-sm">
        <div className="container flex h-16 items-center justify-between gap-4">
          <BrandLogo href="/" />
          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex"
          >
            <a
              href="#features"
              className="transition-colors hover:text-foreground"
            >
              Features
            </a>
            <a
              href="#preview"
              className="transition-colors hover:text-foreground"
            >
              Workspace
            </a>
            <Link
              href="/dashboard"
              className="transition-colors hover:text-foreground"
            >
              Dashboard
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Log in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/register">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="container py-16 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <Badge className="mb-5 px-3 py-1">Collaborative To-Do</Badge>
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Organize personal tasks and team work in one clean workspace.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Taskora brings individual to-do lists and shared group workspaces
              together in a minimalist SaaS dashboard designed for clarity.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" className="w-full sm:w-auto" asChild>
                <Link href="/register">
                  Create Free Account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto"
                asChild
              >
                <Link href="/dashboard">
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  Open Dashboard
                </Link>
              </Button>
            </div>
          </div>

          {/* Static Workspace Layout Preview */}
          <div id="preview" className="mx-auto mt-14 max-w-5xl">
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-md">
              <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3">
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                </div>
                <span className="truncate text-xs font-medium text-muted-foreground">
                  app.taskora / dashboard
                </span>
                <Badge variant="outline" className="shrink-0 bg-card text-[11px]">
                  Layout Preview
                </Badge>
              </div>
              <div className="grid min-h-[280px] grid-cols-1 md:grid-cols-12">
                <div className="hidden border-r border-border bg-muted/20 p-4 md:col-span-3 md:block">
                  <div className="space-y-1.5">
                    {[
                      "Dashboard",
                      "My Tasks",
                      "Groups",
                      "Activity Log",
                      "Profile",
                      "Settings",
                    ].map(
                      (item, idx) => (
                        <div
                          key={item}
                          className={`rounded-lg px-3 py-2 text-xs font-medium ${
                            idx === 0
                              ? "bg-primary/10 text-primary"
                              : "text-muted-foreground"
                          }`}
                        >
                          {item}
                        </div>
                      )
                    )}
                  </div>
                </div>
                <div className="space-y-4 p-5 md:col-span-9 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-foreground">
                        Workspace Overview
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Clean card hierarchy for metrics, tasks, and shared groups
                      </p>
                    </div>
                    <Badge variant="secondary">Light Theme</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {["Personal Tasks", "Shared Groups", "Completed"].map(
                      (label) => (
                        <div
                          key={label}
                          className="rounded-xl border border-border bg-background/70 p-3.5"
                        >
                          <p className="text-xs text-muted-foreground">
                            {label}
                          </p>
                          <p className="mt-2 text-lg font-semibold text-foreground">
                            —
                          </p>
                        </div>
                      )
                    )}
                  </div>
                  <div className="rounded-xl border border-dashed border-border bg-muted/30 p-6 text-center">
                    <p className="text-xs font-medium text-muted-foreground">
                      Modular content slots ready for tasks, group boards, and
                      activity feeds
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Highlights */}
        <section
          id="features"
          className="border-t border-border bg-card/60 py-16 sm:py-20"
        >
          <div className="container">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Built for calm, structured collaboration
              </h2>
              <p className="mt-3 text-sm text-muted-foreground sm:text-base">
                Every view follows a clean, predictable layout so teams stay
                focused on what matters next.
              </p>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card key={feature.title}>
                    <CardHeader className="space-y-3">
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"
                        aria-hidden="true"
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <CardTitle>{feature.title}</CardTitle>
                      <CardDescription className="leading-relaxed">
                        {feature.description}
                      </CardDescription>
                    </CardHeader>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="container py-16">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-card p-8 shadow-sm sm:flex-row sm:items-center sm:p-10">
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                Ready to start collaborating with your team?
              </h2>
              <p className="text-sm text-muted-foreground">
                Create an account, start a group, and send your invite link in
                seconds.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild>
                <Link href="/dashboard">Open Dashboard</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card">
        <div className="container flex flex-col items-center justify-between gap-4 py-6 text-xs text-muted-foreground sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Taskora. Collaborative To-Do.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/login" className="hover:text-foreground">
              Login
            </Link>
            <Link href="/register" className="hover:text-foreground">
              Register
            </Link>
            <Link href="/dashboard" className="hover:text-foreground">
              Dashboard
            </Link>
            <Link href="/groups" className="hover:text-foreground">
              Groups
            </Link>
            <Link href="/terms" className="hover:text-foreground">
              Terms &amp; Agreements
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
