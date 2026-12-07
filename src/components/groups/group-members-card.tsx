"use client";

import * as React from "react";
import { Shield, UserMinus } from "lucide-react";
import {
  removeMemberAction,
  updateMemberRoleAction,
} from "@/app/(dashboard)/groups/actions";
import { Spinner } from "@/components/loading/spinner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { GroupMemberWithProfile, GroupRole } from "@/lib/types";

function getInitialsLocal(name: string, email: string) {
  const source = (name.trim() || email.split("@")[0] || "M").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

interface GroupMembersCardProps {
  groupId: string;
  members: GroupMemberWithProfile[];
  currentUserId: string;
  currentRole: GroupRole;
}

export function GroupMembersCard({
  groupId,
  members,
  currentUserId,
  currentRole,
}: GroupMembersCardProps) {
  const [busyUserId, setBusyUserId] = React.useState<string | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = React.useState<string | null>(
    null
  );
  const [feedback, setFeedback] = React.useState<{
    error?: string;
    success?: string;
  }>({});
  const [pending, startTransition] = React.useTransition();

  const isOwner = currentRole === "owner";
  const isManager = currentRole === "owner" || currentRole === "admin";

  function handleRoleToggle(member: GroupMemberWithProfile) {
    const nextRole = member.role === "admin" ? "member" : "admin";
    setFeedback({});
    setBusyUserId(member.user_id);
    startTransition(async () => {
      const res = await updateMemberRoleAction(
        groupId,
        member.user_id,
        nextRole
      );
      setFeedback(res);
      setBusyUserId(null);
    });
  }

  function handleRemove(member: GroupMemberWithProfile) {
    setFeedback({});
    setBusyUserId(member.user_id);
    startTransition(async () => {
      const res = await removeMemberAction(groupId, member.user_id);
      setFeedback(res);
      setConfirmRemoveId(null);
      setBusyUserId(null);
    });
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Members</CardTitle>
          <Badge variant="secondary">{members.length}</Badge>
        </div>
        <CardDescription>
          Everyone with access to this group&apos;s tasks and roles.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {feedback.error && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {feedback.error}
          </p>
        )}
        {feedback.success && (
          <p
            role="status"
            className="text-xs font-medium text-emerald-700 dark:text-emerald-400"
          >
            {feedback.success}
          </p>
        )}

        <ul className="space-y-3.5">
          {members.map((member) => {
            const name =
              member.profile?.full_name || member.profile?.email || "Member";
            const email = member.profile?.email || "";
            const isSelf = member.user_id === currentUserId;
            const isRowBusy = pending && busyUserId === member.user_id;
            const canChangeRole = isOwner && !isSelf && member.role !== "owner";
            const canRemove =
              !isSelf &&
              member.role !== "owner" &&
              (isOwner || (isManager && member.role === "member"));

            return (
              <li key={member.user_id} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback>
                        {getInitialsLocal(name, email)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {name}
                        {isSelf && (
                          <span className="ml-1 text-xs text-muted-foreground">
                            (You)
                          </span>
                        )}
                      </p>
                      {email && (
                        <p className="truncate text-xs text-muted-foreground">
                          {email}
                        </p>
                      )}
                    </div>
                  </div>
                  <Badge
                    variant={
                      member.role === "owner"
                        ? "default"
                        : member.role === "admin"
                          ? "secondary"
                          : "outline"
                    }
                    className="shrink-0 capitalize"
                  >
                    {member.role}
                  </Badge>
                </div>

                {(canChangeRole || canRemove) && (
                  <div className="flex flex-wrap items-center gap-1.5 pl-10">
                    {canChangeRole && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isRowBusy}
                        onClick={() => handleRoleToggle(member)}
                        className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                      >
                        {isRowBusy ? (
                          <Spinner size="xs" />
                        ) : (
                          <Shield className="h-3 w-3" aria-hidden="true" />
                        )}
                        {member.role === "admin" ? "Set Member" : "Make Admin"}
                      </Button>
                    )}

                    {canRemove &&
                      (confirmRemoveId === member.user_id ? (
                        <>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={isRowBusy}
                            onClick={() => handleRemove(member)}
                            className="h-7 px-2 text-xs"
                          >
                            {isRowBusy && <Spinner size="xs" />}
                            Confirm Remove
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isRowBusy}
                            onClick={() => setConfirmRemoveId(null)}
                            className="h-7 px-2 text-xs"
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isRowBusy}
                          onClick={() => setConfirmRemoveId(member.user_id)}
                          className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
                        >
                          <UserMinus className="h-3 w-3" aria-hidden="true" />
                          Remove
                        </Button>
                      ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
