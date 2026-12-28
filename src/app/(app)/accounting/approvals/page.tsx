import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AccountingEmpty, AccountingUnavailable } from "@/components/accounting/accounting-states";
import { LinkTabs } from "@/components/accounting/link-tabs";
import { ReasonFormDialog } from "@/components/accounting/reason-dialogs";
import { FinanceActionButton } from "@/components/finance/action-button";
import { getAccounts, getJournalDrafts, getLedgerCurrency } from "@/lib/accounting";
import { DEFAULT_CURRENCY, formatDate, formatMinor } from "@/lib/accounting-forms";
import { approveJournalDraft, rejectJournalDraft } from "@/lib/actions/accounting";

export const metadata: Metadata = { title: "Journal approvals" };

const TABS = [
  { value: "pending", label: "Waiting", href: "/accounting/approvals" },
  { value: "approved", label: "Approved", href: "/accounting/approvals?status=approved" },
  { value: "rejected", label: "Rejected", href: "/accounting/approvals?status=rejected" },
];

export default async function ApprovalsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const tab = TABS.find((t) => t.value === status) ?? TABS[0];
  const [result, accounts, ledgerCurrency] = await Promise.all([
    getJournalDrafts(tab.value),
    getAccounts(),
    getLedgerCurrency(),
  ]);
  const currency = ledgerCurrency ?? DEFAULT_CURRENCY;
  // Drafts store account codes. An approver needs names, but may lack access
  // to the chart, so fall back to the code.
  const accountName = new Map(
    accounts.status === "ok" ? accounts.data.map((a) => [a.code, `${a.account_number} ${a.name}`]) : []
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-medium">Journal approvals</h2>
        <p className="text-sm text-muted-foreground">You can&apos;t approve a journal that you sent yourself.</p>
      </div>
      <LinkTabs label="Approval status" tabs={TABS} active={tab.value} />

      {result.status !== "ok" ? (
        <AccountingUnavailable status={result.status} what="journal approvals" />
      ) : result.data.results.length === 0 ? (
        <AccountingEmpty
          icon={ClipboardCheck}
          title={tab.value === "pending" ? "Nothing waiting for approval" : `No ${tab.value} journals`}
          hint="Journals sent for approval appear here."
        />
      ) : (
        <ul className="space-y-3">
          {result.data.results.map((draft) => (
            <li key={draft.public_id} className="space-y-3 rounded-lg border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-medium">{draft.description}</h3>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(draft.entry_date)}
                    {draft.reference && ` · ${draft.reference}`}
                    {" · "}
                    <span className="tabular-nums">
                      {formatMinor(
                        draft.lines.reduce((sum, line) => sum + (line.debit_minor ?? 0), 0),
                        currency
                      )}
                    </span>
                  </p>
                </div>
                <Badge variant={draft.status === "pending" ? "outline" : "secondary"}>{tab.label}</Badge>
              </div>

              <ul className="divide-y rounded-md border text-sm">
                {draft.lines.map((line, index) => (
                  <li key={index} className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-3 py-2">
                    <span className="min-w-0">
                      {accountName.get(line.account ?? "") ?? line.account}
                      {line.description && <span className="text-muted-foreground"> · {line.description}</span>}
                    </span>
                    <span className="ml-auto whitespace-nowrap tabular-nums">
                      {line.debit_minor ? "Debit " : "Credit "}
                      {formatMinor(line.debit_minor || line.credit_minor, currency)}
                    </span>
                  </li>
                ))}
              </ul>

              {draft.decision_note && <p className="text-sm text-muted-foreground">Reason: {draft.decision_note}</p>}
              {draft.journal && (
                <Link
                  href={`/accounting/journals/${draft.journal}`}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  View posted journal
                </Link>
              )}
              {draft.status === "pending" && (
                <div className="flex flex-wrap gap-2">
                  <FinanceActionButton
                    label="Approve and post"
                    action={approveJournalDraft.bind(null, draft.public_id)}
                  />
                  <ReasonFormDialog
                    trigger={
                      <Button variant="outline" size="sm">
                        Reject
                      </Button>
                    }
                    title="Reject this journal"
                    description="Your reason is kept with the journal."
                    submitLabel="Reject journal"
                    action={rejectJournalDraft.bind(null, draft.public_id)}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
