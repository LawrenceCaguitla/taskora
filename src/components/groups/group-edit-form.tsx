"use client";

import * as React from "react";
import { updateGroupAction } from "@/app/(dashboard)/groups/actions";
import { Spinner } from "@/components/loading/spinner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionState } from "@/lib/types";

const INITIAL_STATE: ActionState = {};

export function GroupEditForm({
  groupId,
  initialName,
  initialDescription,
}: {
  groupId: string;
  initialName: string;
  initialDescription: string;
}) {
  const [state, action, pending] = React.useActionState(
    updateGroupAction,
    INITIAL_STATE
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Edit Group Details</CardTitle>
        <CardDescription>
          Update this group&apos;s name or description for all members.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-3">
          <input type="hidden" name="groupId" value={groupId} />
          <div className="space-y-1.5">
            <Label htmlFor="edit-group-name">Group name</Label>
            <Input
              id="edit-group-name"
              name="name"
              defaultValue={initialName}
              required
              maxLength={80}
              disabled={pending}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-group-desc">Description</Label>
            <Input
              id="edit-group-desc"
              name="description"
              defaultValue={initialDescription}
              placeholder="Short workspace description"
              maxLength={200}
              disabled={pending}
            />
          </div>
          {state.error && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {state.error}
            </p>
          )}
          {state.success && (
            <p
              role="status"
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400"
            >
              {state.success}
            </p>
          )}
          <Button type="submit" size="sm" className="w-full" disabled={pending}>
            {pending && <Spinner size="sm" />}
            {pending ? "Saving..." : "Save Group Details"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
