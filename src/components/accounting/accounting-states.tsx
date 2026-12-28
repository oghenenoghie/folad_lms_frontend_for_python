import type { LucideIcon } from "lucide-react";

export function AccountingUnavailable({ status, what }: { status: "forbidden" | "not_found" | "error"; what: string }) {
  return status === "forbidden" ? (
    <p className="text-sm text-muted-foreground">
      You don&apos;t have access to {what}. Ask an administrator for permission.
    </p>
  ) : (
    <p role="alert" className="text-sm text-destructive">
      We couldn&apos;t load {what}. Refresh the page to try again.
    </p>
  );
}

export function AccountingEmpty({ icon: Icon, title, hint }: { icon: LucideIcon; title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-16 text-center">
      <Icon className="h-8 w-8 text-muted-foreground" />
      <p className="font-medium">{title}</p>
      <p className="text-sm text-muted-foreground">{hint}</p>
    </div>
  );
}
