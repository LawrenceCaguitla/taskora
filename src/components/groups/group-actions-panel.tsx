"use client";

import * as React from "react";
import { KeyRound, Plus } from "lucide-react";
import {
  createGroupAction,
  joinGroupAction,
} from "@/app/(dashboard)/groups/actions";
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
import { cn } from "@/lib/utils";

const INITIAL_STATE: ActionState = {};

export function GroupActionsPanel({
  initialInviteCode = "",
}: {
  initialInviteCode?: string;
}) {
  const [createState, createAction, creating] = React.useActionState(
    createGroupAction,
    INITIAL_STATE
  );
  const [joinState, joinAction, joining] = React.useActionState(
    joinGroupAction,
    INITIAL_STATE
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Create Group */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Create a New Group</CardTitle>
          <CardDescription>
            Start a shared to-do space and get an invite link for teammates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={createAction} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="group-name">Group name</Label>
              <Input
                id="group-name"
                name="name"
                placeholder="e.g. Capstone Project, Weekend Trip"
                required
                maxLength={80}
                disabled={creating}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="group-description">Description (optional)</Label>
              <Input
                id="group-description"
                name="description"
                placeholder="What is this group working on?"
                maxLength={200}
                disabled={creating}
              />
            </div>
            {createState.error && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {createState.error}
              </p>
            )}
            <Button type="submit" size="sm" disabled={creating}>
              {creating ? (
                <Spinner size="sm" />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              {creating ? "Creating..." : "Create Group"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Join Group via Code / Link */}
      <Card
        className={cn(
          initialInviteCode && "border-primary/50 ring-1 ring-primary/20"
        )}
      >
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Join with Invite Code</CardTitle>
          <CardDescription>
            {initialInviteCode
              ? "Invite code detected from your link — click Join Group to enter."
              : "Paste a friend's invite code to join their shared workspace."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={joinAction} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="invite-code">Invite code</Label>
              <Input
                id="invite-code"
                name="inviteCode"
                defaultValue={initialInviteCode}
                placeholder="e.g. a1b2c3d4e5"
                required
                disabled={joining}
              />
            </div>
            {joinState.error && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {joinState.error}
              </p>
            )}
            <Button
              type="submit"
              variant={initialInviteCode ? "default" : "outline"}
              size="sm"
              disabled={joining}
            >
              {joining ? (
                <Spinner size="sm" />
              ) : (
                <KeyRound className="h-4 w-4" aria-hidden="true" />
              )}
              {joining ? "Joining..." : "Join Group"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
