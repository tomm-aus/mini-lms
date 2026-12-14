import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/form-error";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getBrowserTimeZone } from "@/lib/dates";
import { showApiError } from "@/lib/forms";
import { bookingFormSchema } from "../form-schemas";
import { useCreateConsultation } from "../hooks/use-create-consultation";

interface BookingFormProps {
  onBooked: () => void;
}

export function BookingForm({ onBooked }: BookingFormProps) {
  const { mutateAsync } = useCreateConsultation();
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: { firstName: "", lastName: "", reason: "", scheduledAt: "" },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async (consultation) => {
    try {
      await mutateAsync(consultation);
      onBooked();
    } catch (error) {
      showApiError(error, setError);
    }
  });

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <FormField label="First name" error={errors.firstName?.message}>
          {(control) => (
            <Input
              {...control}
              autoComplete="given-name"
              {...register("firstName")}
            />
          )}
        </FormField>
        <FormField label="Last name" error={errors.lastName?.message}>
          {(control) => (
            <Input
              {...control}
              autoComplete="family-name"
              {...register("lastName")}
            />
          )}
        </FormField>
      </div>
      <FormField label="Reason for consultation" error={errors.reason?.message}>
        {(control) => <Textarea {...control} {...register("reason")} />}
      </FormField>
      <FormField
        label={`Date and time (${getBrowserTimeZone()})`}
        error={errors.scheduledAt?.message}
      >
        {(control) => (
          <Input
            {...control}
            type="datetime-local"
            {...register("scheduledAt")}
          />
        )}
      </FormField>
      <FormError message={errors.root?.message} />
      <Button type="submit" disabled={isSubmitting}>
        Book consultation
      </Button>
    </form>
  );
}
