"use server";

import { revalidatePath } from "next/cache";
import { authorizedDjangoFetch } from "@/lib/session";
import { toActionResult, type ActionResult } from "@/lib/action-result";
import { ISO_DATE, parseMinor, reasonSchema, reversalSchema } from "@/lib/accounting-forms";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const fail = (message: string): ActionResult => ({ success: false, message, errors: null, data: null });

/** POSTs to the accounting API. On success it refreshes every accounting
 * screen, since one posting changes journals, approvals and reports alike. */
async function post(path: string, done: string, body: unknown = {}): Promise<ActionResult> {
  let result: ActionResult;
  try {
    const res = await authorizedDjangoFetch(`/api/v1/accounting/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    result = await toActionResult(res);
  } catch {
    // The request may have reached Django before the connection dropped.
    return fail("We lost contact with the server. Check whether this went through before you try again.");
  }
  if (!result.success) return result;
  revalidatePath("/accounting", "layout");
  return { ...result, message: done };
}

export type JournalInput = {
  mode: "post" | "draft";
  currency: string;
  entry_date: string;
  description: string;
  reference: string;
  lines: { account: string; debit: string; credit: string; description: string }[];
};

/** Repeats the form's checks, because a server action can be called directly.
 * The API checks balance, period and permission again. */
export async function submitJournal(input: JournalInput): Promise<ActionResult> {
  if (!ISO_DATE.test(input.entry_date)) return fail("Choose a date.");
  if (!/^[A-Z]{3}$/.test(input.currency)) return fail("The ledger currency is unknown.");
  const description = input.description.trim();
  if (!description) return fail("Add a description.");

  const lines = [];
  let debits = 0;
  let credits = 0;
  for (const line of input.lines) {
    const debit = parseMinor(line.debit, input.currency);
    const credit = parseMinor(line.credit, input.currency);
    if (debit === null || credit === null) return fail("Check the amounts. Use numbers only.");
    if (!line.account && debit === 0 && credit === 0) continue;
    if (!line.account) return fail("Choose an account on every line.");
    if (debit > 0 === credit > 0) return fail("Give each line a debit or a credit, not both.");
    debits += debit;
    credits += credit;
    lines.push({
      account: line.account,
      debit_minor: debit,
      credit_minor: credit,
      description: line.description.trim().slice(0, 500),
    });
  }
  if (lines.length < 2) return fail("A journal needs at least two lines.");
  if (debits !== credits) return fail("Debits and credits must be equal.");

  const body = {
    source_type: "manual",
    entry_date: input.entry_date,
    description,
    reference: input.reference.trim().slice(0, 255),
    lines,
  };
  return input.mode === "draft"
    ? post("journal-drafts", "Journal sent for approval", body)
    : post("journals", "Journal posted", body);
}

export async function approveJournalDraft(publicId: string) {
  if (!UUID.test(publicId)) return fail("That journal could not be found.");
  return post(`journal-drafts/${publicId}/approve`, "Journal approved and posted");
}

export async function rejectJournalDraft(publicId: string, input: unknown) {
  const parsed = reasonSchema.safeParse(input);
  if (!UUID.test(publicId)) return fail("That journal could not be found.");
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  return post(`journal-drafts/${publicId}/reject`, "Journal rejected", parsed.data);
}

export async function reverseJournal(publicId: string, input: unknown) {
  const parsed = reversalSchema.safeParse(input);
  if (!UUID.test(publicId)) return fail("That journal could not be found.");
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  return post(`journals/${publicId}/reverse`, "Journal reversed", parsed.data);
}

export async function closePeriod(publicId: string) {
  if (!UUID.test(publicId)) return fail("That period could not be found.");
  return post(`periods/${publicId}/close`, "Period closed");
}

export async function reopenPeriod(publicId: string, input: unknown) {
  const parsed = reasonSchema.safeParse(input);
  if (!UUID.test(publicId)) return fail("That period could not be found.");
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  return post(`periods/${publicId}/reopen`, "Period reopened", parsed.data);
}

const validYear = (year: number) => Number.isInteger(year) && year >= 1990 && year <= 2200;

export async function generatePeriods(fiscalYear: number, startMonth: number) {
  if (!validYear(fiscalYear)) return fail("Enter a year between 1990 and 2200.");
  if (!Number.isInteger(startMonth) || startMonth < 1 || startMonth > 12) return fail("Choose a start month.");
  return post("periods/generate", `Periods created for ${fiscalYear}`, {
    fiscal_year: fiscalYear,
    start_month: startMonth,
  });
}

export async function closeFiscalYear(fiscalYear: number) {
  if (!validYear(fiscalYear)) return fail("Choose a fiscal year.");
  return post("periods/close-year", `Fiscal year ${fiscalYear} closed`, { fiscal_year: fiscalYear });
}

export async function addDefaultChart() {
  return post("accounts/seed", "Default accounts added", { include_optional: false });
}
