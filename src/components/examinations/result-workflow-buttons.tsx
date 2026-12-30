"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { advanceResult, publishResults } from "@/lib/actions/examinations";
import { RESULT_STEPS } from "@/lib/result-workflow";

export function AdvanceResultButton({
  assessmentId,
  resultId,
  status,
}: {
  assessmentId: string;
  resultId: string;
  status: string;
}) {
  const [pending, startTransition] = useTransition();
  const step = RESULT_STEPS[status];
  if (!step) return null;

  function advance() {
    startTransition(async () => {
      const result = await advanceResult(assessmentId, resultId, status);
      if (!result.success) toast.error(result.errors?.join(" ") || result.message || "Could not update the score");
    });
  }

  return (
    <Button type="button" variant="secondary" size="sm" onClick={advance} disabled={pending}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {step.label}
    </Button>
  );
}

export function PublishAllButton({
  assessmentId,
  results,
}: {
  assessmentId: string;
  results: { id: string; status: string }[];
}) {
  const [pending, startTransition] = useTransition();

  function publish() {
    startTransition(async () => {
      const { published, error } = await publishResults(assessmentId, results);
      if (error) toast.error(`Published ${published} of ${results.length}. ${error}`);
      else toast.success(`Published ${published} score${published === 1 ? "" : "s"}`);
    });
  }

  return (
    <Button type="button" size="sm" onClick={publish} disabled={pending}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      Publish all ({results.length})
    </Button>
  );
}
