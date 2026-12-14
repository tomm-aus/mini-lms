import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/form-error";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getBrowserTimeZone, utcToLocalInput } from "@/lib/dates";
import { showApiError } from "@/lib/forms";
import { rescheduleFormSchema } from "../form-schemas";
import { useUpdateConsultation } from "../hooks/use-update-consultation";
import type { Consultation } from "../types";

interface RescheduleFormProps {
  consultation: Consultation;
  onSaved: () => void;
}

export function RescheduleForm({ consultation, onSaved }: RescheduleFormProps) {
  const { mutateAsync } = useUpdateConsultation(consultation.id);
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(rescheduleFormSchema),
    defaultValues: {
      scheduledAt: utcToLocalInput(
        consultation.scheduledAt,
        getBrowserTimeZone(),
      ),
    },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async (changes) => {
    try {
      await mutateAsync(changes);
      onSaved();
    } catch (error) {
      showApiError(error, setError);
    }
  });

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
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
        Save new time
      </Button>
    </form>
  );
}
