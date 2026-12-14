import { XIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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
  onMoved: () => void;
}

/** Asks first, because cancelling cannot be undone. */
export function CancelDialog({ consultation, onMoved }: CancelDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { mutateAsync, isPending, error } = useUpdateConsultation(
    consultation.id,
  );

  const cancel = async () => {
    try {
      await mutateAsync({ status: "cancelled" });
      toast.success("Booking cancelled");
      onMoved();
    } catch {
      // Shown in the dialog, from the mutation's error state.
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" className="text-destructive">
          <XIcon aria-hidden />
          Cancel booking
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel this booking?</DialogTitle>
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
          <Button variant="destructive" disabled={isPending} onClick={cancel}>
            Yes, cancel it
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
