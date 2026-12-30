"use client";

import { QRCodeSVG } from "qrcode.react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Opens the public verification page for this invoice. The token in the URL
 * is signed by the API; the code carries nothing else. */
export function InvoiceQr({ url, invoiceNumber }: { url: string; invoiceNumber: string }) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg border p-4">
      <div className="rounded bg-white p-2">
        <QRCodeSVG value={url} size={112} level="M" title={`QR code to verify invoice ${invoiceNumber}`} />
      </div>
      <div className="max-w-sm space-y-2 text-sm">
        <h2 className="font-medium">Verify this invoice</h2>
        <p className="text-muted-foreground">
          Scan the code to check that this invoice came from the school and that its number and amount are unchanged.
        </p>
        <Button type="button" variant="outline" size="sm" className="print:hidden" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Print invoice
        </Button>
      </div>
    </div>
  );
}
