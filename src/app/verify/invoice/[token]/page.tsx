import type { Metadata } from "next";
import { ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatMinor } from "@/lib/accounting-forms";
import { INVOICE_STATUS_LABELS } from "@/lib/finance";
import { verifyInvoice } from "@/lib/invoice-verification";

export const metadata: Metadata = { title: "Verify an Invoice", robots: { index: false, follow: false } };

const PROBLEMS = {
  altered: {
    title: "Don't trust this invoice",
    text: "The code belongs to a real invoice, but its details don't match what the school issued. Contact the school before you pay.",
  },
  unknown: {
    title: "No matching invoice",
    text: "This code doesn't match any invoice we have. Scan it again, or contact the school before you pay.",
  },
  busy: {
    title: "Not checked yet",
    text: "Too many invoices are being checked right now. Wait a minute, then refresh this page.",
  },
  error: {
    title: "Not checked yet",
    text: "We couldn't check this invoice. That says nothing about whether it's genuine. Refresh this page to try again.",
  },
};

export default async function VerifyInvoicePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const result = await verifyInvoice(token);
  const invoice = result.status === "genuine" ? result.data : null;
  const problem = result.status === "genuine" ? null : PROBLEMS[result.status];
  const rejected = result.status === "altered" || result.status === "unknown";

  return (
    <main className="flex min-h-screen justify-center bg-muted/30 p-4 py-10">
      <div className="w-full max-w-lg space-y-4">
        <div className="flex flex-col items-center gap-2 text-center">
          {invoice ? (
            <ShieldCheck className="h-10 w-10 text-green-600" />
          ) : rejected ? (
            <ShieldAlert className="h-10 w-10 text-destructive" />
          ) : (
            <ShieldQuestion className="h-10 w-10 text-muted-foreground" />
          )}
          <h1 className="text-xl font-semibold">Invoice Verification</h1>
        </div>

        {invoice && (
          <Card>
            <CardHeader className="flex flex-row items-start justify-between space-y-0">
              <div>
                <CardTitle className="text-base">{invoice.invoice_number}</CardTitle>
                <CardDescription>{invoice.school_name}</CardDescription>
              </div>
              <Badge className="bg-green-700 text-white hover:bg-green-700">Genuine</Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-muted-foreground">Amount</dt>
                  <dd className="font-medium whitespace-nowrap tabular-nums">
                    {formatMinor(invoice.total_minor, invoice.currency_code)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Status today</dt>
                  <dd className="font-medium">{INVOICE_STATUS_LABELS[invoice.status] ?? invoice.status}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Student&apos;s initials</dt>
                  <dd className="font-medium">{invoice.student_initials}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Issued</dt>
                  <dd className="font-medium">{formatDate(invoice.issued_at)}</dd>
                </div>
                {invoice.due_date && (
                  <div>
                    <dt className="text-muted-foreground">Due</dt>
                    <dd className="font-medium">{formatDate(invoice.due_date)}</dd>
                  </div>
                )}
              </dl>
              <p className="text-sm text-muted-foreground">
                Check that the invoice number and amount match your copy. If they don&apos;t, contact the school before
                you pay.
              </p>
            </CardContent>
          </Card>
        )}

        {problem && (
          <Card role="alert">
            <CardHeader>
              <CardTitle className="text-base">{problem.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{problem.text}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}
