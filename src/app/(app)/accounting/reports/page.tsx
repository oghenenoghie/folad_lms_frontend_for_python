import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccountingUnavailable } from "@/components/accounting/accounting-states";
import { LinkTabs } from "@/components/accounting/link-tabs";
import { getBalanceSheet, getIncomeStatement, getTrialBalance } from "@/lib/accounting";
import { ACCOUNT_TYPE_LABELS, ISO_DATE, formatDate, formatMinor, todayISO } from "@/lib/accounting-forms";
import type { StatementLine } from "@/lib/accounting-types";

export const metadata: Metadata = { title: "Financial statements" };

const TABS = [
  { value: "trial", label: "Trial balance", href: "/accounting/reports" },
  { value: "income", label: "Income statement", href: "/accounting/reports?report=income" },
  { value: "balance", label: "Balance sheet", href: "/accounting/reports?report=balance" },
];

type SearchParams = { report?: string; as_of?: string; from?: string; to?: string };
const dateOr = (value: string | undefined, fallback: string) => (value && ISO_DATE.test(value) ? value : fallback);

function StatementSection({
  title,
  lines,
  total,
  currency,
}: {
  title: string;
  lines: { key: string; number?: string; name: string; amount: number }[];
  total: number;
  currency: string;
}) {
  return (
    <TableBody className="border-b">
      <TableRow className="bg-muted/50">
        <TableHead scope="rowgroup" colSpan={2}>
          {title}
        </TableHead>
      </TableRow>
      {lines.map((line) => (
        <TableRow key={line.key}>
          <TableCell className="whitespace-normal">
            {line.number && <span className="text-muted-foreground tabular-nums">{line.number} </span>}
            {line.name}
          </TableCell>
          <TableCell className="text-right tabular-nums">{formatMinor(line.amount, currency)}</TableCell>
        </TableRow>
      ))}
      <TableRow className="font-medium">
        <TableCell>Total {title.toLowerCase()}</TableCell>
        <TableCell className="text-right tabular-nums">{formatMinor(total, currency)}</TableCell>
      </TableRow>
    </TableBody>
  );
}

const toLines = (lines: StatementLine[]) =>
  lines.map((line) => ({
    key: line.account,
    number: line.account_number,
    name: line.name,
    amount: line.amount_minor,
  }));

function BalanceBadge({ balanced }: { balanced: boolean }) {
  return <Badge variant={balanced ? "outline" : "destructive"}>{balanced ? "Balanced" : "Out of balance"}</Badge>;
}

async function TrialBalanceReport({ asOf }: { asOf: string }) {
  const result = await getTrialBalance(asOf);
  if (result.status !== "ok") return <AccountingUnavailable status={result.status} what="the trial balance" />;
  const report = result.data;
  const amount = (minor: number) => (minor ? formatMinor(minor, report.currency_code) : "");

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>As of {formatDate(asOf)}</span>
        <BalanceBadge balanced={report.is_balanced} />
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Account</TableHead>
            <TableHead>Type</TableHead>
            <TableHead className="text-right">Debit</TableHead>
            <TableHead className="text-right">Credit</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {report.rows.map((row) => (
            <TableRow key={row.account}>
              <TableCell>
                <span className="text-muted-foreground tabular-nums">{row.account_number}</span> {row.name}
              </TableCell>
              <TableCell>{ACCOUNT_TYPE_LABELS[row.type] ?? row.type}</TableCell>
              <TableCell className="text-right tabular-nums">{amount(row.debit_minor)}</TableCell>
              <TableCell className="text-right tabular-nums">{amount(row.credit_minor)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2}>Total</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatMinor(report.total_debit_minor, report.currency_code)}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatMinor(report.total_credit_minor, report.currency_code)}
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}

async function IncomeStatementReport({ from, to }: { from: string; to: string }) {
  if (from > to) {
    return (
      <p role="alert" className="text-sm text-destructive">
        The start date is after the end date. Change one of them.
      </p>
    );
  }
  const result = await getIncomeStatement(from, to);
  if (result.status !== "ok") return <AccountingUnavailable status={result.status} what="the income statement" />;
  const report = result.data;

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {formatDate(from)} to {formatDate(to)}
      </p>
      <Table>
        <StatementSection
          title="Revenue"
          lines={toLines(report.revenue)}
          total={report.total_revenue_minor}
          currency={report.currency_code}
        />
        <StatementSection
          title="Expenses"
          lines={toLines(report.expenses)}
          total={report.total_expenses_minor}
          currency={report.currency_code}
        />
        <TableFooter>
          <TableRow>
            <TableCell>{report.net_income_minor < 0 ? "Net loss" : "Net income"}</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatMinor(report.net_income_minor, report.currency_code)}
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}

async function BalanceSheetReport({ asOf }: { asOf: string }) {
  const result = await getBalanceSheet(asOf);
  if (result.status !== "ok") return <AccountingUnavailable status={result.status} what="the balance sheet" />;
  const report = result.data;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>As of {formatDate(asOf)}</span>
        <BalanceBadge balanced={report.is_balanced} />
      </div>
      <Table>
        <StatementSection
          title="Assets"
          lines={toLines(report.assets)}
          total={report.total_assets_minor}
          currency={report.currency_code}
        />
        <StatementSection
          title="Liabilities"
          lines={toLines(report.liabilities)}
          total={report.total_liabilities_minor}
          currency={report.currency_code}
        />
        <StatementSection
          title="Equity"
          lines={[
            ...toLines(report.equity),
            {
              key: "current-earnings",
              name: "Current earnings (year not closed yet)",
              amount: report.current_earnings_minor,
            },
          ]}
          total={report.total_equity_minor}
          currency={report.currency_code}
        />
      </Table>
    </div>
  );
}

export default async function StatementsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const active = TABS.find((tab) => tab.value === params.report)?.value ?? "trial";
  const today = todayISO();
  const asOf = dateOr(params.as_of, today);
  const from = dateOr(params.from, `${today.slice(0, 4)}-01-01`);
  const to = dateOr(params.to, today);

  return (
    <div className="space-y-4">
      <h2 className="font-medium">Financial statements</h2>
      <LinkTabs label="Statement" tabs={TABS} active={active} />

      <form key={active} method="get" className="flex flex-wrap items-end gap-3 print:hidden">
        <input type="hidden" name="report" value={active} />
        {active === "income" ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="from">From</Label>
              <Input id="from" name="from" type="date" required defaultValue={from} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="to">To</Label>
              <Input id="to" name="to" type="date" required defaultValue={to} />
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="as_of">As of</Label>
            <Input id="as_of" name="as_of" type="date" required defaultValue={asOf} />
          </div>
        )}
        <Button type="submit" variant="secondary">
          Show statement
        </Button>
      </form>

      {active === "income" ? (
        <IncomeStatementReport from={from} to={to} />
      ) : active === "balance" ? (
        <BalanceSheetReport asOf={asOf} />
      ) : (
        <TrialBalanceReport asOf={asOf} />
      )}
    </div>
  );
}
