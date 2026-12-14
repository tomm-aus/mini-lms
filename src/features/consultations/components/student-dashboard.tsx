"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookingDialog } from "./booking-dialog";
import { ConsultationList } from "./consultation-list";

export function StudentDashboard() {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">My consultations</h1>
        <BookingDialog />
      </div>
      <Tabs defaultValue="todo">
        <TabsList>
          <TabsTrigger value="todo">To do</TabsTrigger>
          <TabsTrigger value="done">Done</TabsTrigger>
        </TabsList>
        <TabsContent value="todo">
          <ConsultationList view="todo" emptyMessage="Nothing booked yet." />
        </TabsContent>
        <TabsContent value="done">
          <ConsultationList
            view="done"
            emptyMessage="Completed and cancelled consultations appear here."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
