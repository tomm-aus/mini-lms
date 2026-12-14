import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { DateTimePicker } from "@/components/date-time-picker";
import { FormError } from "@/components/form-error";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { describeInstant, getBrowserTimeZone } from "@/lib/dates";
import { showApiError } from "@/lib/forms";
import { bookingFormSchema } from "../form-schemas";
import { useCreateConsultation } from "../hooks/use-create-consultation";

export interface StudentName {
  firstName: string;
  lastName: string;
}

interface BookingFormProps {
  /** Fills in the name, which can be changed for this booking. */
  student: StudentName;
  onBooked: () => void;
}

export function BookingForm({ student, onBooked }: BookingFormProps) {
  const { mutateAsync } = useCreateConsultation();
  const { control, register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: { ...student, reason: "", scheduledAt: "" },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async (consultation) => {
    try {
      await mutateAsync(consultation);
      const when = describeInstant(
        consultation.scheduledAt,
        getBrowserTimeZone(),
      );
      toast.success(`Booked: ${when}`);
      onBooked();
    } catch (error) {
      showApiError(error, setError);
    }
  });

  return (
    <form onSubmit={submit} className="grid gap-6" noValidate>
      <div className="grid items-start gap-6 md:grid-cols-2">
        <Controller
          control={control}
          name="scheduledAt"
          render={({ field, fieldState }) => (
            <DateTimePicker
              ref={field.ref}
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
            />
          )}
        />
        <div className="grid gap-4">
          <FormField label="First name" error={errors.firstName?.message}>
            {(props) => (
              <Input
                {...props}
                autoComplete="given-name"
                {...register("firstName")}
              />
            )}
          </FormField>
          <FormField label="Last name" error={errors.lastName?.message}>
            {(props) => (
              <Input
                {...props}
                autoComplete="family-name"
                {...register("lastName")}
              />
            )}
          </FormField>
          <FormField
            label="Reason for consultation"
            error={errors.reason?.message}
          >
            {(props) => (
              <Textarea {...props} rows={5} {...register("reason")} />
            )}
          </FormField>
        </div>
      </div>
      <FormError message={errors.root?.message} />
      <Button type="submit" variant="cta" disabled={isSubmitting}>
        {isSubmitting ? "Booking…" : "Book consultation"}
      </Button>
    </form>
  );
}
