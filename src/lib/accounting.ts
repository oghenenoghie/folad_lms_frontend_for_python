import "server-only";
import { djangoFetch } from "@/lib/session";
import type { DetailResult, Envelope, Paginated } from "@/lib/api-types";
import type {
  BalanceSheet,
  ChartAccount,
  IncomeStatement,
  JournalDetail,
  JournalDraft,
  JournalRow,
  Period,
  TrialBalance,
} from "@/lib/accounting-types";

/** Adds "error" to DetailResult: on a ledger, "the server failed" must not
 * read as "you have no access" or as an empty book. */
export type AccountingResult<T> = DetailResult<T> | { status: "error" };

async function load<T>(path: string): Promise<AccountingResult<T>> {
  try {
    const res = await djangoFetch(`/api/v1/accounting/${path}`);
    if (res.status === 403) return { status: "forbidden" };
    if (res.status === 404) return { status: "not_found" };
    if (!res.ok) return { status: "error" };
    const body: Envelope<T> = await res.json();
    return body.success && body.data ? { status: "ok", data: body.data } : { status: "error" };
  } catch {
    return { status: "error" };
  }
}

function query(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, value);
  return search.size > 0 ? `?${search}` : "";
}

/** Every account, across pages: the API caps page_size at 100, and an account
 * missing from the journal form would look like it doesn't exist. */
export async function getAccounts(type?: string): Promise<AccountingResult<ChartAccount[]>> {
  const accounts: ChartAccount[] = [];
  for (let page = 1; ; page += 1) {
    const result = await load<Paginated<ChartAccount>>(
      `accounts${query({ type, page: String(page), page_size: "100" })}`
    );
    if (result.status !== "ok") return result;
    accounts.push(...result.data.results);
    if (page >= result.data.pagination.total_pages) return { status: "ok", data: accounts };
  }
}

export const getJournals = (page: number) =>
  load<Paginated<JournalRow>>(`journals${query({ page: String(page), page_size: "50" })}`);

export const getJournal = (publicId: string) => load<JournalDetail>(`journals/${encodeURIComponent(publicId)}`);

export const getJournalDrafts = (status: string) =>
  load<{ results: JournalDraft[] }>(`journal-drafts${query({ status })}`);

export const getPeriods = () => load<{ results: Period[] }>("periods");

export const getTrialBalance = (asOf: string) =>
  load<TrialBalance>(`reports/trial-balance${query({ as_of: asOf })}`);

export const getIncomeStatement = (from: string, to: string) =>
  load<IncomeStatement>(`reports/income-statement${query({ date_from: from, date_to: to })}`);

export const getBalanceSheet = (asOf: string) =>
  load<BalanceSheet>(`reports/balance-sheet${query({ as_of: asOf })}`);

/** The currency journals post in. The API has no organization endpoint, so
 * this reads it from the latest journal, then from the trial balance. null
 * means unknown: guessing would put the decimal point in the wrong place. */
export async function getLedgerCurrency(): Promise<string | null> {
  const journals = await load<Paginated<JournalRow>>("journals?page_size=1");
  if (journals.status === "ok" && journals.data.results[0]) return journals.data.results[0].currency_code;
  const report = await load<TrialBalance>("reports/trial-balance");
  return report.status === "ok" ? report.data.currency_code : null;
}
