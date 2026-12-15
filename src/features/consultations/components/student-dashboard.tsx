"use client";

import {
  CalendarDaysIcon,
  HistoryIcon,
  MessageCircleQuestionIcon,
  RocketIcon,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookingCallToAction } from "./booking-call-to-action";
import { BookingDialog } from "./booking-dialog";
import { ConsultationList } from "./consultation-list";
import { ConsultationStats } from "./consultation-stats";
import { StudentHero } from "./student-hero";

interface StudentDashboardProps {
  firstName: string;
  lastName: string;
}

export function StudentDashboard({
  firstName,
  lastName,
}: StudentDashboardProps) {
  const student = { firstName, lastName };

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <StudentHero firstName={firstName}>
        <BookingDialog student={student} label="Book consultation" />
      </StudentHero>
      <ConsultationStats />
      <Tabs defaultValue="todo">
        <div className="flex items-center justify-between gap-4">
          <TabsList className="w-full p-1 group-data-[orientation=horizontal]/tabs:h-11 sm:w-fit">
            <TabsTrigger value="todo" className="px-6">
              <CalendarDaysIcon aria-hidden />
              Upcoming
            </TabsTrigger>
            <TabsTrigger value="done" className="px-6">
              <HistoryIcon aria-hidden />
              History
            </TabsTrigger>
          </TabsList>
          {/* On phones, the button of the banner is immediately above the tabs. */}
          <div className="max-sm:hidden">
            <BookingDialog student={student} label="Book consultation" />
          </div>
        </div>
        <TabsContent value="todo">
          <ConsultationList
            view="todo"
            label="Upcoming consultations"
            emptyMessage="Nothing booked yet."
          >
            <BookingCallToAction
              Icon={MessageCircleQuestionIcon}
              title="Stuck on something?"
              description="Lock in a time and get help before it piles up."
            >
              <BookingDialog student={student} label="Book a time" />
            </BookingCallToAction>
          </ConsultationList>
        </TabsContent>
        <TabsContent value="done">
          <ConsultationList
            view="done"
            label="Past consultations"
            emptyMessage="Completed and cancelled consultations will appear here."
          >
            <BookingCallToAction
              Icon={RocketIcon}
              title="Keep the momentum going"
              description="Build on what you’ve covered with another consultation."
            >
              <BookingDialog student={student} label="Book your next one" />
            </BookingCallToAction>
          </ConsultationList>
        </TabsContent>
      </Tabs>
    </div>
  );
}
