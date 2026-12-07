import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { PageHeader } from "@/components/layout/page-header";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Terms and Agreements",
};

const POLICY_SECTIONS = [
  {
    title: "1. Acceptance of Terms",
    body: "By creating an account or accessing Taskora, you agree to follow these workspace terms and any future policy updates published on this page. Placeholder copy — replace with your finalized legal wording before public launch.",
  },
  {
    title: "2. Account Registration & Security",
    body: "Users are responsible for keeping login credentials private and providing accurate account information. Planned account safeguards include email verification and password recovery flows.",
  },
  {
    title: "3. Collaborative Groups & Shared Content",
    body: "Tasks, notes, and group memberships created inside shared workspaces are visible to authorized members of that group. Group owners and members are expected to collaborate respectfully.",
  },
  {
    title: "4. Account Status & Deactivation",
    body: "Taskora plans to support reversible account deactivation rather than immediate permanent deletion, allowing account status management while protecting collaborative history.",
  },
  {
    title: "5. Privacy & Data Handling",
    body: "Personal profile fields and task records are stored solely to operate your Taskora workspace and are protected by access controls. Final privacy and data retention terms will be detailed here.",
  },
];

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-sm">
        <div className="container flex h-16 items-center justify-between gap-4">
          <BrandLogo href="/" />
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

      <main className="container flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-3xl space-y-6">
          <PageHeader
            title="Terms and Agreements"
            badge="Starter Placeholder"
            backHref="/"
            backLabel="Back to home"
            description="Review the Taskora workspace terms, account responsibilities, and collaborative usage guidelines."
          />

          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileText
                    className="h-4 w-4 text-primary"
                    aria-hidden="true"
                  />
                  Workspace Agreement Overview
                </CardTitle>
                <CardDescription>
                  Placeholder structure prepared for final Terms of Service and
                  registration acceptance.
                </CardDescription>
              </div>
              <Badge variant="secondary" className="shrink-0">
                Draft
              </Badge>
            </CardHeader>
            <CardContent className="space-y-6">
              {POLICY_SECTIONS.map((section) => (
                <section key={section.title} className="space-y-1.5">
                  <h2 className="text-sm font-semibold text-foreground">
                    {section.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {section.body}
                  </p>
                </section>
              ))}
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-4 text-sm">
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Return to Registration
            </Link>
            <Link
              href="/dashboard"
              className="text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Open Dashboard
            </Link>
          </div>
        </div>
      </main>

      <footer className="border-t border-border bg-card">
        <div className="container flex flex-col items-center justify-between gap-4 py-6 text-xs text-muted-foreground sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Taskora. Collaborative To-Do.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/" className="hover:text-foreground">
              Home
            </Link>
            <Link href="/login" className="hover:text-foreground">
              Login
            </Link>
            <Link href="/register" className="hover:text-foreground">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
