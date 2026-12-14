import type { ReactNode } from "react";
import { StudyBackdrop } from "@/components/study-backdrop";
import { useConsultationStats } from "../hooks/use-consultation-stats";

interface StudentHeroProps {
  firstName: string;
  /** The button that opens the booking form. */
  children: ReactNode;
}

export function StudentHero({ firstName, children }: StudentHeroProps) {
  const { data } = useConsultationStats();

  return (
    <div className="relative overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground sm:p-8">
      <StudyBackdrop />
      <div className="relative grid max-w-md justify-items-start gap-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight break-words">
          {firstName ? `Hello, ${firstName}.` : "Hello."}
        </h1>
        <p className="mb-3 text-lg text-primary-foreground/90">
          {describeProgress(data?.upcoming)}
        </p>
        {children}
      </div>
    </div>
  );
}

function describeProgress(upcoming = 0): string {
  if (upcoming === 0) return "What would you like to work on next?";
  if (upcoming === 1) return "You have 1 consultation coming up.";
  return `You have ${upcoming} consultations coming up.`;
}
