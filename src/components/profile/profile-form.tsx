"use client";

import * as React from "react";
import { updateProfileAction } from "@/app/(dashboard)/profile/actions";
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
import type { ActionState, Profile } from "@/lib/types";

const INITIAL_STATE: ActionState = {};

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = React.useActionState(
    updateProfileAction,
    INITIAL_STATE
  );

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Personal Details</CardTitle>
        <CardDescription>
          Update how your name and title appear across personal views and shared
          groups.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="profile-name">Display name</Label>
              <Input
                id="profile-name"
                name="fullName"
                defaultValue={profile.full_name}
                required
                maxLength={80}
                disabled={pending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-email">Email address</Label>
              <Input
                id="profile-email"
                type="email"
                defaultValue={profile.email}
                disabled
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-role">Workspace title</Label>
            <Input
              id="profile-role"
              name="workspaceTitle"
              defaultValue={profile.workspace_title}
              placeholder="e.g. Product Designer, Student, Project Lead"
              maxLength={100}
              disabled={pending}
            />
          </div>

          {state.error && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {state.error}
            </p>
          )}
          {state.success && (
            <p role="status" className="text-xs font-medium text-emerald-700">
              {state.success}
            </p>
          )}

          <div className="flex justify-end pt-2">
            <Button type="submit" size="sm" disabled={pending}>
              {pending && <Spinner size="sm" />}
              {pending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
