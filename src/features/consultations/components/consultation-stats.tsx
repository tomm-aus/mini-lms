import { CalendarClockIcon, CircleAlertIcon, TrophyIcon } from "lucide-react";
import { useConsultationStats } from "../hooks/use-consultation-stats";
import { StatTile } from "./stat-tile";

export function ConsultationStats() {
  const { data } = useConsultationStats();

  return (
    <ul aria-label="Your progress" className="grid grid-cols-3 gap-3">
      <StatTile
        Icon={CalendarClockIcon}
        label="Upcoming"
        value={data?.upcoming}
      />
      <StatTile Icon={TrophyIcon} label="Completed" value={data?.completed} />
      <StatTile Icon={CircleAlertIcon} label="Overdue" value={data?.overdue} />
    </ul>
  );
}
