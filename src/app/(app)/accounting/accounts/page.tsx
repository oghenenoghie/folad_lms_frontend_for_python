import type { Metadata } from "next";
import { Landmark } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccountingEmpty, AccountingUnavailable } from "@/components/accounting/accounting-states";
import { LinkTabs } from "@/components/accounting/link-tabs";
import { FinanceActionButton } from "@/components/finance/action-button";
import { getAccounts } from "@/lib/accounting";
import { ACCOUNT_TYPE_LABELS } from "@/lib/accounting-forms";
import { addDefaultChart } from "@/lib/actions/accounting";

export const metadata: Metadata = { title: "Chart of accounts" };

const TABS = [
  { value: "all", label: "All", href: "/accounting/accounts" },
  ...Object.entries(ACCOUNT_TYPE_LABELS).map(([value, label]) => ({
    value,
    label,
    href: `/accounting/accounts?type=${value}`,
  })),
];

export default async function AccountsPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const active = TABS.find((tab) => tab.value === type)?.value ?? "all";
  const result = await getAccounts(active === "all" ? undefined : active);
  const isEmptyChart = result.status === "ok" && result.data.length === 0 && active === "all";

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-medium">Chart of accounts</h2>
          <p className="text-sm text-muted-foreground">
            An accountant hasn&apos;t reviewed the default accounts. Have them checked before you rely on a statement.
          </p>
        </div>
        {isEmptyChart && <FinanceActionButton label="Add default accounts" action={addDefaultChart} />}
      </div>
      <LinkTabs label="Account type" tabs={TABS} active={active} />

      {result.status !== "ok" ? (
        <AccountingUnavailable status={result.status} what="the chart of accounts" />
      ) : result.data.length === 0 ? (
        <AccountingEmpty
          icon={Landmark}
          title="No accounts"
          hint={isEmptyChart ? "Add the default accounts to get started." : "There are no accounts of this type."}
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Number</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Use</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.data.map((account) => (
              <TableRow key={account.public_id}>
                <TableCell className="tabular-nums">{account.account_number}</TableCell>
                <TableCell
                  className={account.is_posting ? undefined : "font-medium"}
                  style={{ paddingLeft: `${0.5 + Math.max(0, account.level - 1) * 1.25}rem` }}
                >
                  {account.name}
                </TableCell>
                <TableCell>{ACCOUNT_TYPE_LABELS[account.type] ?? account.type}</TableCell>
                <TableCell>{account.is_posting ? "Posting" : "Heading"}</TableCell>
                <TableCell>
                  <Badge variant={account.is_active ? "outline" : "secondary"}>
                    {account.is_active ? "Active" : "Inactive"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
