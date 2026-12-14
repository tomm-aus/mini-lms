import type { Ref } from "react";
import { LocalDateTime } from "@/components/local-date-time";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Consultation } from "../types";
import { StatusBadge } from "./status-badge";

interface AdminConsultationsTableProps {
  consultations: Consultation[];
  ref: Ref<HTMLElement>;
}

export function AdminConsultationsTable({
  consultations,
  ref,
}: AdminConsultationsTableProps) {
  return (
    // Focusable so keyboard users can scroll it sideways on small screens. The
    // table's own wrapper must not scroll too, because it cannot be focused.
    <section
      ref={ref}
      tabIndex={0}
      aria-label="Consultations table"
      className="scroll-mt-4 *:data-[slot=table-container]:overflow-visible overflow-x-auto rounded-2xl border bg-card shadow-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <Table>
        <TableHeader>
          <TableRow className="bg-secondary hover:bg-secondary">
            <TableHead className="px-4">When</TableHead>
            <TableHead className="px-4">Student</TableHead>
            <TableHead className="px-4">Reason</TableHead>
            <TableHead className="px-4">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {consultations.map((consultation) => (
            <TableRow key={consultation.id} className="align-top">
              <TableCell className="p-4 font-medium">
                <LocalDateTime iso={consultation.scheduledAt} />
              </TableCell>
              <TableCell className="min-w-40 p-4 break-words whitespace-normal">
                {consultation.firstName} {consultation.lastName}
              </TableCell>
              <TableCell className="min-w-64 p-4 break-words whitespace-pre-wrap">
                {consultation.reason}
              </TableCell>
              <TableCell className="p-4">
                <StatusBadge consultation={consultation} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}
