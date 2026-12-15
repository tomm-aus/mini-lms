import { useId, type Ref } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { getBrowserTimeZone } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  describeDay,
  toCalendarDate,
  toDateValue,
} from "./date-time-picker-values";
import { FieldError } from "./field-error";
import { TimeSelect } from "./time-select";

interface DateTimePickerProps {
  /** Local time as YYYY-MM-DDTHH:mm. The date or the time can be missing. */
  value: string;
  onChange: (value: string) => void;
  error?: string;
  /** Lets the form move the focus here if there is an error. */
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
  const isDateInvalid = Boolean(error) && date === "";
  // If the user chose a date, the user must change the time to correct the
  // error.
  const isTimeInvalid = Boolean(error) && (date !== "" || time === "");

  return (
    <fieldset
      className="grid min-w-0 gap-3"
      aria-describedby={error ? errorId : undefined}
    >
      <legend className="mb-2 font-semibold">Date and time</legend>
      <Calendar
        mode="single"
        weekStartsOn={1}
        selected={selected}
        defaultMonth={selected}
        labels={{ labelDayButton: describeDay }}
        disabled={{ before: new Date() }}
        onSelect={(day) => onChange(`${day ? toDateValue(day) : ""}T${time}`)}
        classNames={{ root: "w-full" }}
        className={cn(
          "rounded-lg border border-input bg-card [--cell-size:--spacing(8)] min-[375px]:[--cell-size:--spacing(9)]",
          isDateInvalid &&
            "border-destructive inset-ring-1 inset-ring-destructive",
        )}
      />
      <div className="grid gap-2">
        <Label htmlFor={id}>Time</Label>
        <TimeSelect
          ref={ref}
          id={id}
          value={time}
          onChange={(newTime) => onChange(`${date}T${newTime}`)}
          aria-invalid={isTimeInvalid}
        />
        <FieldError id={errorId} message={error} />
        <p className="text-sm text-muted-foreground">
          Times are in {getBrowserTimeZone().replaceAll("_", " ")}.
        </p>
      </div>
    </fieldset>
  );
}
