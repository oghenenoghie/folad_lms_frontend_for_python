"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatMinor, parseMinor } from "@/lib/accounting-forms";
import { submitJournal } from "@/lib/actions/accounting";
import type { SelectOption } from "@/components/schools/entity-form-dialog";

type Line = { id: number; account: string; debit: string; credit: string; description: string };
const blankLine = (id: number): Line => ({ id, account: "", debit: "", credit: "", description: "" });

const COLUMNS = "sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_8.5rem_8.5rem_2.25rem] sm:gap-3";

export function JournalForm({
  accountOptions,
  currency,
  today,
}: {
  accountOptions: SelectOption[];
  currency: string;
  today: string;
}) {
  const router = useRouter();
  const [date, setDate] = useState(today);
  const [description, setDescription] = useState("");
  const [reference, setReference] = useState("");
  const [lines, setLines] = useState<Line[]>([blankLine(0), blankLine(1)]);
  const [nextId, setNextId] = useState(2);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const totals = useMemo(() => {
    let debit = 0;
    let credit = 0;
    let invalid = false;
    for (const line of lines) {
      const d = parseMinor(line.debit, currency);
      const c = parseMinor(line.credit, currency);
      if (d === null || c === null) invalid = true;
      debit += d ?? 0;
      credit += c ?? 0;
    }
    return { debit, credit, invalid };
  }, [lines, currency]);
  const balanced = !totals.invalid && totals.debit > 0 && totals.debit === totals.credit;

  const update = (id: number, patch: Partial<Line>) =>
    setLines((current) => current.map((line) => (line.id === id ? { ...line, ...patch } : line)));

  function submit(mode: "post" | "draft") {
    startTransition(async () => {
      setError(null);
      const result = await submitJournal({ mode, currency, entry_date: date, description, reference, lines });
      if (result.success) {
        toast.success(result.message ?? "Saved");
        router.push(mode === "post" ? "/accounting/journals" : "/accounting/approvals");
      } else {
        setError(result.errors?.join(" ") || result.message || "Something went wrong");
      }
    });
  }

  let balanceMessage = "Enter the amounts. Debits and credits must be equal.";
  if (totals.invalid) balanceMessage = "Check the amounts. One of them isn't a valid number.";
  else if (balanced) balanceMessage = "Debits and credits are equal.";
  else if (totals.debit !== totals.credit)
    balanceMessage = `Out of balance by ${formatMinor(Math.abs(totals.debit - totals.credit), currency)}.`;

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        // Enter in a field must not post to the ledger by accident: only the
        // button that was pressed decides, and it carries its own mode.
        const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        submit(submitter?.value === "post" ? "post" : "draft");
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="journal-date">Date</Label>
          <Input id="journal-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="journal-description">Description</Label>
          <Input
            id="journal-description"
            required
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="journal-reference">Reference (optional)</Label>
          <Input
            id="journal-reference"
            maxLength={255}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </div>
      </div>

      <div className="rounded-lg border">
        <div aria-hidden className={`hidden border-b px-4 py-2 text-sm font-medium ${COLUMNS}`}>
          <span>Account</span>
          <span>Note</span>
          <span className="text-right">Debit</span>
          <span className="text-right">Credit</span>
          <span />
        </div>
        {lines.map((line, index) => (
          <div
            key={line.id}
            role="group"
            aria-label={`Line ${index + 1}`}
            className={`grid grid-cols-2 gap-3 border-b p-4 sm:items-center sm:py-2 ${COLUMNS}`}
          >
            <div className="col-span-2 min-w-0 sm:col-span-1">
              <Select value={line.account} onValueChange={(account) => update(line.id, { account })}>
                <SelectTrigger className="w-full" aria-label={`Line ${index + 1} account`}>
                  <SelectValue placeholder="Choose an account" />
                </SelectTrigger>
                <SelectContent position="popper">
                  {accountOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Input
              className="col-span-2 sm:col-span-1"
              aria-label={`Line ${index + 1} note`}
              placeholder="Note"
              maxLength={500}
              value={line.description}
              onChange={(e) => update(line.id, { description: e.target.value })}
            />
            <Input
              className="text-right tabular-nums"
              aria-label={`Line ${index + 1} debit`}
              aria-invalid={parseMinor(line.debit, currency) === null}
              placeholder="Debit"
              inputMode="decimal"
              autoComplete="off"
              value={line.debit}
              onChange={(e) => update(line.id, e.target.value ? { debit: e.target.value, credit: "" } : { debit: "" })}
            />
            <Input
              className="text-right tabular-nums"
              aria-label={`Line ${index + 1} credit`}
              aria-invalid={parseMinor(line.credit, currency) === null}
              placeholder="Credit"
              inputMode="decimal"
              autoComplete="off"
              value={line.credit}
              onChange={(e) => update(line.id, e.target.value ? { credit: e.target.value, debit: "" } : { credit: "" })}
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="col-span-2 justify-self-end sm:col-span-1"
              aria-label={`Remove line ${index + 1}`}
              disabled={lines.length <= 2}
              onClick={() => setLines((current) => current.filter((l) => l.id !== line.id))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-muted/50 px-4 py-3">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setLines((current) => [...current, blankLine(nextId)]);
              setNextId((id) => id + 1);
            }}
          >
            <Plus className="h-4 w-4" />
            Add line
          </Button>
          <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm font-medium tabular-nums">
            <div className="flex gap-2">
              <dt className="text-muted-foreground">Debits</dt>
              <dd className="whitespace-nowrap">{formatMinor(totals.debit, currency)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-muted-foreground">Credits</dt>
              <dd className="whitespace-nowrap">{formatMinor(totals.credit, currency)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <p aria-live="polite" className="text-sm text-muted-foreground">
        {balanceMessage}
      </p>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" value="draft" disabled={!balanced || pending}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          Send for approval
        </Button>
        <Button type="submit" value="post" variant="outline" disabled={!balanced || pending}>
          Post without approval
        </Button>
      </div>
    </form>
  );
}
