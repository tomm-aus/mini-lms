import { ApiError } from "@/lib/api/api-error";
import { apiRoute } from "@/lib/api/api-route";

/** Sends a problem response for an API path that does not exist. */
const notFound = apiRoute(async () => {
  throw new ApiError(404, "route_not_found", "No API route has this path.");
});

export const GET = notFound;
export const POST = notFound;
export const PATCH = notFound;
export const PUT = notFound;
export const DELETE = notFound;
