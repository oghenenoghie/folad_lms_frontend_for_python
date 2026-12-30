import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccountingEmpty, AccountingUnavailable } from "@/components/accounting/accounting-states";
import { CloseYearForm, GeneratePeriodsForm } from "@/components/accounting/period-tools";
import { ReasonFormDialog } from "@/components/accounting/reason-dialogs";
import { FinanceActionButton } from "@/components/finance/action-button";
import { getPeriods } from "@/lib/accounting";
import { formatDate, todayISO } from "@/lib/accounting-forms";
import { closePeriod, reopenPeriod } from "@/lib/actions/accounting";

export const metadata: Metadata = { title: "Accounting periods" };

export default async function PeriodsPage() {
  const result = await getPeriods();
  const periods = result.status === "ok" ? result.data.results : [];
  const years = [...new Set(periods.map((period) => period.fiscal_year))].sort((a, b) => a - b);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-medium">Accounting periods</h2>
        <p className="text-sm text-muted-foreground">
          Nothing can post to a closed period. Once you create periods, dates outside them are refused, and that
          includes fee invoices and payments.
        </p>
      </div>

      {result.status !== "ok" ? (
        <AccountingUnavailable status={result.status} what="accounting periods" />
      ) : (
        <>
          <GeneratePeriodsForm defaultYear={Number(todayISO().slice(0, 4))} />
          {periods.length === 0 ? (
            <AccountingEmpty
              icon={CalendarDays}
              title="No periods yet"
              hint="Until you create some, journals can post on any date."
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Year</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-1" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {periods.map((period) => (
                    <TableRow key={period.public_id}>
                      <TableCell className="tabular-nums">{period.fiscal_year}</TableCell>
                      <TableCell>{period.name}</TableCell>
                      <TableCell>
                        {formatDate(period.start_date)} – {formatDate(period.end_date)}
                      </TableCell>
                      <TableCell className="max-w-64 whitespace-normal">
                        <Badge variant={period.status === "open" ? "outline" : "secondary"}>
                          {period.status === "open" ? "Open" : "Closed"}
                        </Badge>
                        {period.reopen_reason && (
                          <p className="mt-1 text-xs text-muted-foreground">Reopened: {period.reopen_reason}</p>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {period.status === "open" ? (
                          <FinanceActionButton
                            label="Close period"
                            variant="outline"
                            action={closePeriod.bind(null, period.public_id)}
                          />
                        ) : (
                          <ReasonFormDialog
                            trigger={
                              <Button variant="outline" size="sm">
                                Reopen period
                              </Button>
                            }
                            title={`Reopen ${period.name}`}
                            description="Journals can post to this period again. Your reason is kept on the record."
                            submitLabel="Reopen period"
                            action={reopenPeriod.bind(null, period.public_id)}
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <section className="space-y-3 rounded-lg border p-4">
                <h2 className="font-medium">Year-end close</h2>
                <CloseYearForm years={years} />
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
