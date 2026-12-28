import Link from "next/link";
import { cn } from "@/lib/utils";

/** Tabs that are links, so each view has its own address and works with the
 * back button. */
export function LinkTabs({
  label,
  tabs,
  active,
}: {
  label: string;
  tabs: { value: string; label: string; href: string }[];
  active: string;
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-1 print:hidden">
      {tabs.map((tab) => (
        <Link
          key={tab.value}
          href={tab.href}
          aria-current={tab.value === active ? "page" : undefined}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
            tab.value === active
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
