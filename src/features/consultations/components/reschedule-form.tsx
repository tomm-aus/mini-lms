import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { DateTimePicker } from "@/components/date-time-picker";
import { FormError } from "@/components/form-error";
import { Button } from "@/components/ui/button";
import {
  describeInstant,
  getBrowserTimeZone,
  utcToLocalInput,
} from "@/lib/dates";
import { showApiError } from "@/lib/forms";
import { rescheduleFormSchema } from "../form-schemas";
import { useUpdateConsultation } from "../hooks/use-update-consultation";
import type { Consultation } from "../types";

interface RescheduleFormProps {
  consultation: Consultation;
  onSaved: () => void;
}

export function RescheduleForm({ consultation, onSaved }: RescheduleFormProps) {
  const timeZone = getBrowserTimeZone();
  const { mutateAsync } = useUpdateConsultation(consultation.id);
  const { control, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(rescheduleFormSchema),
    defaultValues: {
      scheduledAt: utcToLocalInput(consultation.scheduledAt, timeZone),
    },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async (changes) => {
    try {
      await mutateAsync({ etag: consultation.etag, changes });
      toast.success(
        `Moved to ${describeInstant(changes.scheduledAt, timeZone)}`,
      );
      onSaved();
    } catch (error) {
      showApiError(error, setError);
    }
  });

  return (
    <form onSubmit={submit} className="grid gap-6" noValidate>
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
      <FormError message={errors.root?.message} />
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Save new time"}
      </Button>
    </form>
  );
}
