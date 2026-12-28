import type { ReactNode } from "react";
import { AccountingNav } from "@/components/accounting/accounting-nav";

export default function AccountingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="text-xl font-semibold">Accounting</h1>
        <p className="text-sm text-muted-foreground">
          The school&apos;s ledger. A posted journal can be reversed, but never edited.
        </p>
      </div>
      <AccountingNav />
      {children}
    </div>
  );
}
