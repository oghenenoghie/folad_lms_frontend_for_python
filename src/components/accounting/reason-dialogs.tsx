"use client";

import type { ReactNode } from "react";
import { EntityFormDialog } from "@/components/schools/entity-form-dialog";
import {
  reasonDefaults,
  reasonFields,
  reasonSchema,
  reversalFields,
  reversalSchema,
  type ReasonFormValues,
  type ReversalFormValues,
} from "@/lib/accounting-forms";
import type { ActionResult } from "@/lib/action-result";

export function ReasonFormDialog(props: {
  trigger: ReactNode;
  title: string;
  description: string;
  submitLabel: string;
  action: (values: ReasonFormValues) => Promise<ActionResult<unknown>>;
}) {
  return <EntityFormDialog {...props} schema={reasonSchema} fields={reasonFields} defaultValues={reasonDefaults} />;
}

export function ReversalFormDialog({
  today,
  ...props
}: {
  trigger: ReactNode;
  today: string;
  action: (values: ReversalFormValues) => Promise<ActionResult<unknown>>;
}) {
  return (
    <EntityFormDialog
      {...props}
      title="Reverse this journal"
      description="This posts an opposite journal. Both stay on the record, and a journal can be reversed only once."
      submitLabel="Reverse journal"
      schema={reversalSchema}
      fields={reversalFields}
      defaultValues={{ reversal_date: today, reason: "" }}
    />
  );
}
