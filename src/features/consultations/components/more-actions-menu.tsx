import { EllipsisIcon, XIcon } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Consultation } from "../types";
import { CancelDialog } from "./cancel-dialog";

interface MoreActionsMenuProps {
  consultation: Consultation;
  onMoved: () => void;
}

/** Keeps cancelling available without making it look like a main action. */
export function MoreActionsMenu({
  consultation,
  onMoved,
}: MoreActionsMenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [isCancelOpen, setIsCancelOpen] = useState(false);

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            ref={triggerRef}
            size="icon-lg"
            variant="ghost"
            className="ml-auto"
            aria-label="More options"
          >
            <EllipsisIcon aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            className="py-2.5"
            onSelect={() => setIsCancelOpen(true)}
          >
            <XIcon aria-hidden />
            Cancel booking
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <CancelDialog
        consultation={consultation}
        isOpen={isCancelOpen}
        onOpenChange={setIsCancelOpen}
        onMoved={onMoved}
        returnFocusRef={triggerRef}
      />
    </>
  );
}
