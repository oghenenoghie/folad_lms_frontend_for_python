import type { Metadata } from "next";
import { Landmark } from "lucide-react";
import { AccountingEmpty, AccountingUnavailable } from "@/components/accounting/accounting-states";
import { JournalForm } from "@/components/accounting/journal-form";
import { getAccounts, getLedgerCurrency } from "@/lib/accounting";
import { todayISO } from "@/lib/accounting-forms";

export const metadata: Metadata = { title: "New journal" };

export default async function NewJournalPage() {
  const [accounts, currency] = await Promise.all([getAccounts(), getLedgerCurrency()]);
  const accountOptions =
    accounts.status === "ok"
      ? accounts.data
          .filter((account) => account.is_posting && account.is_active)
          .map((account) => ({ value: account.code, label: `${account.account_number} ${account.name}` }))
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-medium">New journal</h2>
        <p className="text-sm text-muted-foreground">
          Send it for approval and someone else must approve it before it posts. Posting without approval needs a
          separate permission.
        </p>
      </div>
      {accounts.status !== "ok" ? (
        <AccountingUnavailable status={accounts.status} what="the chart of accounts" />
      ) : accountOptions.length === 0 ? (
        <AccountingEmpty
          icon={Landmark}
          title="No accounts to post to"
          hint="Add accounts under Chart of accounts first."
        />
      ) : currency === null ? (
        <p role="alert" className="text-sm text-destructive">
          We couldn&apos;t confirm your ledger&apos;s currency, so amounts can&apos;t be entered safely. Ask an
          administrator for access to journals or accounting reports.
        </p>
      ) : (
        <JournalForm accountOptions={accountOptions} currency={currency} today={todayISO()} />
      )}
    </div>
  );
}
