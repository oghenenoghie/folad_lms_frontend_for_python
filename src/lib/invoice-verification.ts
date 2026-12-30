import "server-only";
import { DJANGO_API_URL } from "@/lib/env";
import type { Envelope } from "@/lib/api-types";
import type { InvoiceStatus } from "@/lib/finance";

export type InvoiceVerification = {
  authentic: true;
  invoice_number: string;
  school_name: string;
  student_initials: string;
  total_minor: number;
  currency_code: string;
  status: InvoiceStatus;
  issued_at: string;
  due_date: string | null;
};

export type InvoiceVerificationResult =
  | { status: "genuine"; data: InvoiceVerification }
  | { status: "altered" | "unknown" | "busy" | "error" };

/** Public lookup by the signed token in an invoice's QR code. Uses plain fetch
 * rather than djangoFetch: DRF answers 401 to an expired token even on an
 * AllowAny view, which would fail a genuine invoice for a signed-in visitor. */
export async function verifyInvoice(token: string): Promise<InvoiceVerificationResult> {
  if (!/^[0-9a-f-]{36}\.[A-Za-z0-9_-]{10,40}$/i.test(token)) return { status: "unknown" };
  try {
    const res = await fetch(`${DJANGO_API_URL}/api/v1/invoices/verify/${token}`, { cache: "no-store" });
    if (res.status === 409) return { status: "altered" };
    if (res.status === 404) return { status: "unknown" };
    if (res.status === 429) return { status: "busy" };
    if (!res.ok) return { status: "error" };
    const body: Envelope<InvoiceVerification> = await res.json();
    return body.success && body.data ? { status: "genuine", data: body.data } : { status: "error" };
  } catch {
    return { status: "error" };
  }
}
