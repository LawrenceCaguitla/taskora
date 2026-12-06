import { AlertCircle } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function SetupBanner() {
  return (
    <Card className="border-amber-200 bg-amber-50/70">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2 text-amber-900">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <CardTitle className="text-sm">Supabase Setup Required</CardTitle>
        </div>
        <CardDescription className="text-amber-800">
          Add your Supabase credentials to activate authentication, tasks, and
          collaborative groups.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-xs text-amber-900">
        <p>
          1. Copy <code className="rounded bg-amber-100 px-1.5 py-0.5">.env.example</code>{" "}
          to <code className="rounded bg-amber-100 px-1.5 py-0.5">.env.local</code>{" "}
          and paste <code className="rounded bg-amber-100 px-1.5 py-0.5">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
          and <code className="rounded bg-amber-100 px-1.5 py-0.5">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
        </p>
        <p>
          2. Run <code className="rounded bg-amber-100 px-1.5 py-0.5">supabase/schema.sql</code>{" "}
          in your Supabase SQL Editor, then restart the dev server.
        </p>
      </CardContent>
    </Card>
  );
}
