"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createRecordLogin, type NewLogin } from "@/lib/actions/record-logins";

/** Creating the login re-renders the page with the record linked, so this
 * stays mounted while `linked` and keeps the one-time password on screen. */
export function CreateLoginButton({
  resource,
  publicId,
  linked,
}: {
  resource: "staff" | "guardians";
  publicId: string;
  linked: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [login, setLogin] = useState<NewLogin | null>(null);

  function create() {
    startTransition(async () => {
      const result = await createRecordLogin(resource, publicId);
      if (result.success && result.data) setLogin(result.data);
      else toast.error(result.message ?? "Could not create the login");
    });
  }

  return (
    <>
      {!linked && (
        <Button type="button" variant="secondary" onClick={create} disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
          Create login
        </Button>
      )}
      <Dialog open={login !== null} onOpenChange={(open) => !open && setLogin(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Login created</DialogTitle>
            <DialogDescription>
              Copy these now. The password is shown only once.
            </DialogDescription>
          </DialogHeader>
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-muted-foreground">Email</dt>
              <dd className="break-all font-mono select-all">{login?.email}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Password</dt>
              <dd className="font-mono select-all">{login?.generated_password}</dd>
            </div>
          </dl>
        </DialogContent>
      </Dialog>
    </>
  );
}
