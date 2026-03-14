"use client";

import { Label } from "@/components/ui/label";

export type CalendarDateRange = {
  from?: Date;
  to?: Date;
};

type CalendarProps = {
  value: CalendarDateRange;
  onChange: (next: CalendarDateRange) => void;
};

function toInputValue(date?: Date) {
  if (!date) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function fromInputValue(value: string) {
  if (!value) return undefined;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function Calendar({ value, onChange }: CalendarProps) {
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="from-date">From</Label>
        <input
          id="from-date"
          type="date"
          value={toInputValue(value.from)}
          onChange={(event) =>
            onChange({
              ...value,
              from: fromInputValue(event.target.value)
            })
          }
          className="flex h-10 w-full rounded-md border border-border bg-slate-900 px-3 py-2 text-sm text-slate-100"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="to-date">To</Label>
        <input
          id="to-date"
          type="date"
          value={toInputValue(value.to)}
          onChange={(event) =>
            onChange({
              ...value,
              to: fromInputValue(event.target.value)
            })
          }
          className="flex h-10 w-full rounded-md border border-border bg-slate-900 px-3 py-2 text-sm text-slate-100"
        />
      </div>
    </div>
  );
}
