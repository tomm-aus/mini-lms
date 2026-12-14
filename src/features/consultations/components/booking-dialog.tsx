import { CalendarPlusIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { BookingForm, type StudentName } from "./booking-form";

interface BookingDialogProps {
  student: StudentName;
  label: string;
}

export function BookingDialog({ student, label }: BookingDialogProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="cta">
          <CalendarPlusIcon aria-hidden />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Book a consultation</DialogTitle>
          <DialogDescription>
            Pick a time, then tell us what you need help with.
          </DialogDescription>
        </DialogHeader>
        <BookingForm student={student} onBooked={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
