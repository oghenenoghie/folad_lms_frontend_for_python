import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccountingUnavailable } from "@/components/accounting/accounting-states";
import { ReversalFormDialog } from "@/components/accounting/reason-dialogs";
import { getJournal } from "@/lib/accounting";
import { formatDate, formatMinor, sourceLabel, todayISO } from "@/lib/accounting-forms";
import { reverseJournal } from "@/lib/actions/accounting";

export const metadata: Metadata = { title: "Journal" };

export default async function JournalDetailPage({ params }: { params: Promise<{ publicId: string }> }) {
  const { publicId } = await params;
  const result = await getJournal(publicId);
  if (result.status === "not_found") notFound();
  if (result.status !== "ok") return <AccountingUnavailable status={result.status} what="this journal" />;

  const journal = result.data;
  const amount = (minor: number) => (minor ? formatMinor(minor, journal.currency_code) : "");
  const debits = journal.lines.reduce((sum, line) => sum + line.debit_minor, 0);
  const credits = journal.lines.reduce((sum, line) => sum + line.credit_minor, 0);
  const isManual = journal.source_type === "manual" || journal.source_type === "opening_balance";
  const canReverse = isManual && !journal.is_reversed && !journal.reversal_of;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-medium">{journal.description}</h2>
            <Badge variant={journal.is_reversed ? "secondary" : "outline"}>
              {journal.is_reversed ? "Reversed" : journal.reversal_of ? "Reversal" : "Posted"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {formatDate(journal.entry_date)} · {sourceLabel(journal.source_type)}
            {journal.reference && ` · ${journal.reference}`}
          </p>
          {/* Reversing these here would leave the invoice or payment saying one
              thing and the ledger another. */}
          {journal.source_type.startsWith("fee_") && !journal.is_reversed && (
            <p className="text-sm text-muted-foreground">
              This came from an invoice, payment or refund. To correct it, change it under Invoices.
            </p>
          )}
          {journal.reversal_of && (
            <p className="text-sm">
              <Link href={`/accounting/journals/${journal.reversal_of}`} className="text-primary hover:underline">
                View the original journal
              </Link>
              {journal.reversal_reason && (
                <span className="text-muted-foreground"> · Reason: {journal.reversal_reason}</span>
              )}
            </p>
          )}
        </div>
        {canReverse && (
          <ReversalFormDialog
            trigger={
              <Button variant="outline" size="sm">
                Reverse journal
              </Button>
            }
            today={todayISO()}
            action={reverseJournal.bind(null, journal.public_id)}
          />
        )}
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Account</TableHead>
            <TableHead>Note</TableHead>
            <TableHead className="text-right">Debit</TableHead>
            <TableHead className="text-right">Credit</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {journal.lines.map((line, index) => (
            <TableRow key={index}>
              <TableCell>
                <span className="text-muted-foreground tabular-nums">{line.account_number}</span> {line.account_name}
              </TableCell>
              <TableCell className="max-w-64 whitespace-normal text-muted-foreground">{line.description}</TableCell>
              <TableCell className="text-right tabular-nums">{amount(line.debit_minor)}</TableCell>
              <TableCell className="text-right tabular-nums">{amount(line.credit_minor)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2}>Total</TableCell>
            <TableCell className="text-right tabular-nums">{amount(debits)}</TableCell>
            <TableCell className="text-right tabular-nums">{amount(credits)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}
