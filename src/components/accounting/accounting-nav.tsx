"use client";

import { usePathname } from "next/navigation";
import { LinkTabs } from "@/components/accounting/link-tabs";

const TABS = [
  { value: "journals", label: "Journals", href: "/accounting/journals" },
  { value: "approvals", label: "Approvals", href: "/accounting/approvals" },
  { value: "accounts", label: "Chart of accounts", href: "/accounting/accounts" },
  { value: "reports", label: "Statements", href: "/accounting/reports" },
  { value: "periods", label: "Periods", href: "/accounting/periods" },
];

export function AccountingNav() {
  return <LinkTabs label="Accounting sections" tabs={TABS} active={usePathname().split("/")[2] ?? ""} />;
}
