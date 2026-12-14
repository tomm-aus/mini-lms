import type { ApiErrorBody } from "./api-error";

/** A failed API call, as seen by the browser. */
export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: NonNullable<ApiErrorBody["error"]["fieldErrors"]>;

  constructor(status: number, { error }: ApiErrorBody) {
    super(error.message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = error.code;
    this.fieldErrors = error.fieldErrors ?? {};
  }
}

const UNREADABLE_ERROR: ApiErrorBody = {
  error: { code: "unknown_error", message: "Something went wrong." },
};

interface ApiRequest {
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
}

/** The only way browser code talks to the server. */
export async function apiFetch<T>(
  path: string,
  { method = "GET", body }: ApiRequest = {},
): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 204) return undefined as T;
  if (response.ok) return response.json();

  const errorBody = await response.json().catch(() => UNREADABLE_ERROR);
  throw new ApiClientError(response.status, errorBody);
}
