"use client";

import * as React from "react";
import { Check, Copy, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function InviteLinkCard({ inviteCode }: { inviteCode: string }) {
  const [copied, setCopied] = React.useState<"code" | "link" | null>(null);

  async function copyValue(type: "code" | "link") {
    const value =
      type === "link"
        ? `${window.location.origin}/groups?join=${encodeURIComponent(inviteCode)}`
        : inviteCode;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(type);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // Fallback: ignore if clipboard API unavailable
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Invite Teammates</CardTitle>
        <CardDescription>
          Send this link or code so others can join and collaborate on tasks.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2">
          <code className="text-sm font-semibold tracking-wider text-foreground">
            {inviteCode}
          </code>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => copyValue("code")}
          >
            {copied === "code" ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Code
              </>
            )}
          </Button>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => copyValue("link")}
        >
          {copied === "link" ? (
            <>
              <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Invite Link Copied!
            </>
          ) : (
            <>
              <Link2 className="h-4 w-4" aria-hidden="true" />
              Copy Shareable Invite Link
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
