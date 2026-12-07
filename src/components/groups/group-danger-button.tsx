"use client";

import * as React from "react";
import { LogOut, Trash2 } from "lucide-react";
import {
  deleteGroupAction,
  leaveGroupAction,
} from "@/app/(dashboard)/groups/actions";
import { Spinner } from "@/components/loading/spinner";
import { Button } from "@/components/ui/button";

export function GroupDangerButton({
  groupId,
  mode,
}: {
  groupId: string;
  mode: "leave" | "delete";
}) {
  const [confirming, setConfirming] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  const isDelete = mode === "delete";

  function handleConfirm() {
    setError(null);
    startTransition(async () => {
      const res = isDelete
        ? await deleteGroupAction(groupId)
        : await leaveGroupAction(groupId);
      if (res?.error) {
        setError(res.error);
        setConfirming(false);
      }
    });
  }

  return (
    <div className="space-y-2">
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pending}
            onClick={handleConfirm}
          >
            {pending && <Spinner size="sm" />}
            {pending
              ? isDelete
                ? "Deleting..."
                : "Leaving..."
              : isDelete
                ? "Confirm Delete Group"
                : "Confirm Leave Group"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => setConfirming(false)}
          >
            Cancel
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => setConfirming(true)}
        >
          {isDelete ? (
            <>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete Group
            </>
          ) : (
            <>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Leave Group
            </>
          )}
        </Button>
      )}
      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
