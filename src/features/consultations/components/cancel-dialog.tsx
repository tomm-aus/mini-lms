import type { RefObject } from "react";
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
} from "@/components/ui/dialog";
import { useUpdateConsultation } from "../hooks/use-update-consultation";
import type { Consultation } from "../types";

interface CancelDialogProps {
  consultation: Consultation;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onMoved: () => void;
  /**
   * The menu item that opens this dialog is not there when the dialog closes.
   */
  returnFocusRef: RefObject<HTMLButtonElement | null>;
}

/** Asks the user first, because the user cannot undo a cancellation. */
export function CancelDialog({
  consultation,
  isOpen,
  onOpenChange,
  onMoved,
  returnFocusRef,
}: CancelDialogProps) {
  const { mutateAsync, isPending, error } = useUpdateConsultation(
    consultation.id,
  );

  const cancel = async () => {
    try {
      await mutateAsync({
        etag: consultation.etag,
        changes: { status: "cancelled" },
      });
      toast.success("Booking cancelled");
      onMoved();
    } catch {
      // The dialog shows the error from the mutation.
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocusRef.current?.focus();
        }}
      >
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
