import { useId, type Ref } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { getBrowserTimeZone } from "@/lib/dates";
import {
  TIME_SLOTS,
  describeDay,
  formatSlot,
  toCalendarDate,
  toDateValue,
} from "./date-time-picker-values";

interface DateTimePickerProps {
  /** Local time as YYYY-MM-DDTHH:mm. Either half can be missing. */
  value: string;
  onChange: (value: string) => void;
  error?: string;
  /** Lets the form move focus here when there is an error. */
  ref?: Ref<HTMLSelectElement>;
}

export function DateTimePicker({
  value,
  onChange,
  error,
  ref,
}: DateTimePickerProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const [date = "", time = ""] = value.split("T");
  const selected = toCalendarDate(date);
  // Keeps an existing time that is not one of the usual slots.
  const isCustomTime = time !== "" && !TIME_SLOTS.includes(time);
  const slots = isCustomTime ? [time, ...TIME_SLOTS] : TIME_SLOTS;

  return (
    <fieldset
      className="grid min-w-0 gap-3"
      aria-describedby={error ? errorId : undefined}
    >
      <legend className="mb-2 text-sm font-medium">Date and time</legend>
      <Calendar
        mode="single"
        weekStartsOn={1}
        selected={selected}
        defaultMonth={selected}
        labels={{ labelDayButton: describeDay }}
        disabled={{ before: new Date() }}
        onSelect={(day) => onChange(`${day ? toDateValue(day) : ""}T${time}`)}
        className="rounded-lg border bg-card [--cell-size:--spacing(8)] min-[375px]:[--cell-size:--spacing(9)] sm:[--cell-size:--spacing(10)]"
      />
      <div className="grid gap-2">
        <Label htmlFor={id}>Time</Label>
        <select
          ref={ref}
          id={id}
          value={time}
          onChange={(event) => onChange(`${date}T${event.target.value}`)}
          aria-invalid={Boolean(error)}
          className="h-11 rounded-md border border-input bg-card px-3 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive"
        >
          <option value="">Choose a time</option>
          {slots.map((slot) => (
            <option key={slot} value={slot}>
              {formatSlot(slot)}
            </option>
          ))}
        </select>
        <p className="text-sm text-muted-foreground">
          Times are in {getBrowserTimeZone().replaceAll("_", " ")}.
        </p>
      </div>
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
