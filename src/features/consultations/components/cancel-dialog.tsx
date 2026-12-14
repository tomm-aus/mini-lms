import { useState } from "react";
import { FormError } from "@/components/form-error";
import { LocalDateTime } from "@/components/local-date-time";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useUpdateConsultation } from "../hooks/use-update-consultation";
import type { Consultation } from "../types";

interface CancelDialogProps {
  consultation: Consultation;
}

/** Asks first, because cancelling cannot be undone. */
export function CancelDialog({ consultation }: CancelDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { mutate, isPending, error } = useUpdateConsultation(consultation.id);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost">
          Cancel
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel this consultation?</DialogTitle>
          <DialogDescription>
            <LocalDateTime iso={consultation.scheduledAt} />. This cannot be
            undone, but you can book again.
          </DialogDescription>
        </DialogHeader>
        <FormError message={error?.message} />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Keep it</Button>
          </DialogClose>
          <Button
            variant="destructive"
            disabled={isPending}
            onClick={() =>
              mutate(
                { status: "cancelled" },
                { onSuccess: () => setIsOpen(false) },
              )
            }
          >
            Cancel consultation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
