import { NotFoundMessage } from "@/components/not-found-message";

/** For pages the user cannot access. Fills the space below the header. */
export default function AppNotFound() {
  return (
    <div className="grid flex-1 place-content-center">
      <NotFoundMessage />
    </div>
  );
}
