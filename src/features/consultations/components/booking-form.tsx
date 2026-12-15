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
  /** Fills in the name. The user can change it for this booking. */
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
      <div className="grid gap-6 md:grid-cols-2 md:gap-8">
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
        <fieldset className="grid min-w-0 gap-4 md:grid-rows-[auto_1fr]">
          <legend className="mb-2 font-semibold">Your details</legend>
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <FormField label="First name" error={errors.firstName?.message}>
              {(props) => (
                <Input
                  {...props}
                  autoComplete="given-name"
                  placeholder="e.g. Ada"
                  {...register("firstName")}
                />
              )}
            </FormField>
            <FormField label="Last name" error={errors.lastName?.message}>
              {(props) => (
                <Input
                  {...props}
                  autoComplete="family-name"
                  placeholder="e.g. Nguyen"
                  {...register("lastName")}
                />
              )}
            </FormField>
          </div>
          <FormField
            className="md:grid-rows-[auto_1fr]"
            label="Reason for consultation"
            error={errors.reason?.message}
            hint={
              <p className="text-sm text-muted-foreground">
                A little detail helps us prepare.
              </p>
            }
          >
            {(props) => (
              <Textarea
                {...props}
                className="min-h-32"
                placeholder="e.g. I’d like help planning my English essay"
                {...register("reason")}
              />
            )}
          </FormField>
        </fieldset>
      </div>
      <FormError message={errors.root?.message} />
      <Button
        type="submit"
        variant="cta"
        className="sm:min-w-56 sm:justify-self-end"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Booking…" : "Book consultation"}
      </Button>
    </form>
  );
}
