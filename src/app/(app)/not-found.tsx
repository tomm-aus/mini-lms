import { NotFoundMessage } from "@/components/not-found-message";

/**
 * Shows when the user cannot open a page. It fills the space below the header.
 */
export default function AppNotFound() {
  return (
    <div className="grid flex-1 place-content-center">
      <NotFoundMessage />
    </div>
  );
}
