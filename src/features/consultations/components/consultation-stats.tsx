import { CalendarDaysIcon, CircleAlertIcon, TrophyIcon } from "lucide-react";
import { useConsultationStats } from "../hooks/use-consultation-stats";
import { StatTile } from "./stat-tile";

export function ConsultationStats() {
  const { data } = useConsultationStats();

  return (
    <ul aria-label="Your progress" className="grid grid-cols-3 gap-3">
      <StatTile
        Icon={CalendarDaysIcon}
        label="Upcoming"
        value={data?.upcoming}
        tint="bg-tint-blue"
      />
      <StatTile
        Icon={TrophyIcon}
        label="Completed"
        value={data?.completed}
        tint="bg-tint-lime"
      />
      <StatTile
        Icon={CircleAlertIcon}
        label="Overdue"
        value={data?.overdue}
        tint="bg-tint-peach"
      />
    </ul>
  );
}
