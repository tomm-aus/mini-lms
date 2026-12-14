"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookingDialog } from "./booking-dialog";
import { ConsultationList } from "./consultation-list";

export function StudentDashboard() {
  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold tracking-tight">
          My consultations
        </h1>
        <BookingDialog />
      </div>
      <Tabs defaultValue="todo">
        <TabsList className="h-12 w-full p-1 sm:w-fit">
          <TabsTrigger value="todo" className="px-6">
            Upcoming
          </TabsTrigger>
          <TabsTrigger value="done" className="px-6">
            History
          </TabsTrigger>
        </TabsList>
        <TabsContent value="todo">
          <ConsultationList
            view="todo"
            label="Upcoming consultations"
            emptyMessage="Nothing booked yet. Choose “Book consultation” to get started."
          />
        </TabsContent>
        <TabsContent value="done">
          <ConsultationList
            view="done"
            label="Past consultations"
            emptyMessage="Completed and cancelled consultations will appear here."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
