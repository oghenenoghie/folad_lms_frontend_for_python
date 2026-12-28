import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccountingEmpty, AccountingUnavailable } from "@/components/accounting/accounting-states";
import { getJournals } from "@/lib/accounting";
import { formatDate, formatMinor, sourceLabel } from "@/lib/accounting-forms";

export const metadata: Metadata = { title: "Journals" };

export default async function JournalsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(1, Math.trunc(Number((await searchParams).page)) || 1);
  const result = await getJournals(page);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-medium">Journals</h2>
        <Button asChild size="sm">
          <Link href="/accounting/journals/new">
            <Plus className="h-4 w-4" />
            New journal
          </Link>
        </Button>
      </div>

      {result.status !== "ok" ? (
        <AccountingUnavailable status={result.status} what="journals" />
      ) : result.data.results.length === 0 ? (
        <AccountingEmpty
          icon={BookOpen}
          title="No journals yet"
          hint="Issued invoices, payments and refunds appear here automatically."
        />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.data.results.map((journal) => (
                <TableRow key={journal.public_id}>
                  <TableCell>{formatDate(journal.entry_date)}</TableCell>
                  <TableCell className="max-w-80 min-w-48 whitespace-normal">
                    <Link
                      href={`/accounting/journals/${journal.public_id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {journal.description}
                    </Link>
                    {journal.reference && <p className="text-xs text-muted-foreground">{journal.reference}</p>}
                  </TableCell>
                  <TableCell>{sourceLabel(journal.source_type)}</TableCell>
                  <TableCell>
                    <Badge variant={journal.is_reversed ? "secondary" : "outline"}>
                      {journal.is_reversed ? "Reversed" : journal.reversal_of ? "Reversal" : "Posted"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatMinor(journal.total_minor, journal.currency_code)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {result.data.pagination.total_pages > 1 && (
            <nav aria-label="Journal pages" className="flex items-center justify-between gap-3 text-sm">
              <span className="text-muted-foreground">
                Page {result.data.pagination.page} of {result.data.pagination.total_pages}
              </span>
              <span className="flex gap-2">
                {page > 1 && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/accounting/journals?page=${page - 1}`}>Newer</Link>
                  </Button>
                )}
                {page < result.data.pagination.total_pages && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/accounting/journals?page=${page + 1}`}>Older</Link>
                  </Button>
                )}
              </span>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
