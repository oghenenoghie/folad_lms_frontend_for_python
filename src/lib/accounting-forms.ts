import { z } from "zod";
import type { FieldConfig } from "@/components/schools/entity-form-dialog";

// Client-safe helpers for the accounting screens. Money stays in integer
// minor units throughout: amounts are converted on their decimal string, and
// the number of decimals comes from the currency (NGN 2, KWD 3, XOF 0).

export const DEFAULT_CURRENCY = "NGN";

export function currencyDecimals(currency: string): number {
  try {
    return (
      new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
}

function minorToDecimal(minor: number, decimals: number): string {
  const digits = String(Math.abs(minor)).padStart(decimals + 1, "0");
  const whole = digits.slice(0, digits.length - decimals);
  const fraction = decimals > 0 ? `.${digits.slice(-decimals)}` : "";
  return `${minor < 0 ? "-" : ""}${whole}${fraction}`;
}

/** Same output as lib/finance.ts's formatMoney, without its divide-by-100. */
export function formatMinor(minor: number | null | undefined, currency: string): string {
  if (minor === null || minor === undefined) return "—";
  const decimal = minorToDecimal(minor, currencyDecimals(currency));
  try {
    // Intl formats a decimal string exactly; a number would pass through a float.
    return new Intl.NumberFormat("en", { style: "currency", currency }).format(decimal as `${number}`);
  } catch {
    return `${currency} ${decimal}`;
  }
}

/** "1,234.5" -> 123450 for NGN. Blank is 0; null means not a valid amount. */
export function parseMinor(text: string, currency: string): number | null {
  const decimals = currencyDecimals(currency);
  const clean = text.replace(/,/g, "").trim();
  if (clean === "") return 0;
  const match = /^(\d{1,12})(?:\.(\d+))?$/.exec(clean);
  if (!match) return null;
  const fraction = match[2] ?? "";
  if (fraction.length > decimals) return null;
  return Number(match[1] + fraction.padEnd(decimals, "0"));
}

const SOURCE_LABELS: Record<string, string> = {
  manual: "Manual",
  opening_balance: "Opening balance",
  fee_invoice: "Fee invoice",
  fee_payment: "Fee payment",
  fee_refund: "Fee refund",
  year_end_close: "Year-end close",
  reversal: "Reversal",
};
export const sourceLabel = (source: string) => SOURCE_LABELS[source] ?? source.replace(/_/g, " ");

export const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  asset: "Asset",
  liability: "Liability",
  equity: "Equity",
  revenue: "Revenue",
  expense: "Expense",
};

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Today where the schools are. The UTC date is still yesterday between
 * midnight and 1am in Lagos, which would default a journal to the wrong day. */
export function todayISO(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// Same limits as the API: at most 500 characters, and at least 5 to reopen.
const reason = z.string().trim().min(5, "Give a reason of at least 5 characters").max(500, "Keep it under 500 characters");

export const reasonSchema = z.object({ reason });
export type ReasonFormValues = z.infer<typeof reasonSchema>;
export const reasonFields: FieldConfig<ReasonFormValues>[] = [{ name: "reason", label: "Reason", type: "textarea" }];
export const reasonDefaults: ReasonFormValues = { reason: "" };

export const reversalSchema = z.object({ reversal_date: z.string().regex(ISO_DATE, "Choose a date"), reason });
export type ReversalFormValues = z.infer<typeof reversalSchema>;
export const reversalFields: FieldConfig<ReversalFormValues>[] = [
  { name: "reversal_date", label: "Reversal date", type: "date" },
  { name: "reason", label: "Reason", type: "textarea" },
];
