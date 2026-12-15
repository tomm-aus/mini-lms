import type { FieldErrors, ProblemDetails } from "./api-error";

/** All API paths start with this. Change it for a new API version. */
export const API_BASE = "/api/v1";

/** An API error, as the browser gets it. */
export class ApiClientError extends Error {
  readonly status: number;
  readonly type: string;
  readonly fieldErrors: FieldErrors;

  constructor(problem: ProblemDetails) {
    super(problem.detail ?? problem.title);
    this.name = "ApiClientError";
    this.status = problem.status;
    this.type = problem.type;
    this.fieldErrors = toFieldErrors(problem);
  }
}

interface ApiRequest {
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
  /** The ETag of the version that this change starts from. */
  ifMatch?: string;
}

/** Sends a request to the API. Browser code must use only this function. */
export async function apiFetch<T>(
  path: string,
  { method = "GET", body, ifMatch }: ApiRequest = {},
): Promise<T> {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (ifMatch) headers.set("If-Match", ifMatch);
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 204) return undefined as T;
  if (response.ok) return response.json();

  const problem = await response.json().catch(() => null);
  throw new ApiClientError(problem ?? unreadable(response.status));
}

/** A proxy or a crash can send a body that is not a problem. */
function unreadable(status: number): ProblemDetails {
  return { type: "about:blank", title: "Something went wrong.", status };
}

function toFieldErrors({ errors = [] }: ProblemDetails): FieldErrors {
  const fieldErrors: FieldErrors = {};
  errors.forEach(({ pointer, parameter, detail }) => {
    const field = pointer?.replace("#/", "") ?? parameter;
    if (field) fieldErrors[field] = [...(fieldErrors[field] ?? []), detail];
  });
  return fieldErrors;
}
