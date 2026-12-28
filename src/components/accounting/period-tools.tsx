"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { closeFiscalYear, generatePeriods } from "@/lib/actions/accounting";
import type { ActionResult } from "@/lib/action-result";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function notify(result: ActionResult) {
  if (result.success) toast.success(result.message ?? "Done");
  else toast.error(result.errors?.join(" ") || result.message || "Something went wrong");
}

export function GeneratePeriodsForm({ defaultYear }: { defaultYear: number }) {
  const [year, setYear] = useState(String(defaultYear));
  const [month, setMonth] = useState("1");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => notify(await generatePeriods(Number(year), Number(month))));
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="periods-year">Fiscal year</Label>
        <Input
          id="periods-year"
          inputMode="numeric"
          className="w-28 tabular-nums"
          value={year}
          onChange={(e) => setYear(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="periods-month">First month</Label>
        <Select value={month} onValueChange={setMonth}>
          <SelectTrigger id="periods-month" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MONTHS.map((name, index) => (
              <SelectItem key={name} value={String(index + 1)}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        Create periods
      </Button>
    </form>
  );
}

export function CloseYearForm({ years }: { years: number[] }) {
  const [year, setYear] = useState(String(years[years.length - 1]));
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex flex-col gap-2">
        <Label htmlFor="close-year">Fiscal year</Label>
        <Select value={year} onValueChange={setYear}>
          <SelectTrigger id="close-year" className="w-28 tabular-nums">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {years.map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" disabled={pending}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            Close fiscal year
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close fiscal year {year}?</AlertDialogTitle>
            <AlertDialogDescription>
              This posts a journal that moves all revenue and expense balances into retained earnings. You can do it once
              for each year, while the last period is still open. It can&apos;t be undone from this screen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => startTransition(async () => notify(await closeFiscalYear(Number(year))))}>
              Close {year}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
