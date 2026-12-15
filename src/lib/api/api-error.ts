import { NextResponse } from "next/server";

/** The first part of each problem type URI. The code comes after it. */
export const PROBLEM_TYPE_BASE =
  "https://github.com/tomm-aus/mini-lms/blob/main/docs/api.md#";

export type FieldErrors = Record<string, string[] | undefined>;

/**
 * Tells where the invalid value is: in the JSON body or in the query string.
 */
export type InputLocation = "body" | "query";

/** One invalid value. Use pointer for the body. Use parameter for the query. */
export interface InvalidParam {
  detail: string;
  pointer?: string;
  parameter?: string;
}

/** An error response body, as RFC 9457 specifies. */
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  /** Identifies this error. It contains the request ID. */
  instance?: string;
  errors?: InvalidParam[];
}

interface ApiErrorOptions {
  /** A message about this error only, for example a rule for the full body. */
  detail?: string;
  fieldErrors?: FieldErrors;
  location?: InputLocation;
}

/** An error that the API expects. You can show its message to the user. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly detail?: string;
  readonly fieldErrors?: FieldErrors;
  readonly location: InputLocation;

  constructor(
    status: number,
    code: string,
    title: string,
    { detail, fieldErrors, location = "body" }: ApiErrorOptions = {},
  ) {
    super(title);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.detail = detail;
    this.fieldErrors = fieldErrors;
    this.location = location;
  }

  toProblem(requestId?: string): ProblemDetails {
    return {
      type: `${PROBLEM_TYPE_BASE}${this.code}`,
      title: this.message,
      status: this.status,
      detail: this.detail,
      instance: requestId && `urn:uuid:${requestId}`,
      errors: this.fieldErrors && toInvalidParams(this),
    };
  }
}

/** Makes a response with the problem+json media type from RFC 9457. */
export function problemResponse(
  error: ApiError,
  requestId?: string,
): NextResponse {
  return NextResponse.json(error.toProblem(requestId), {
    status: error.status,
    headers: { "Content-Type": "application/problem+json" },
  });
}

function toInvalidParams({ fieldErrors = {}, location }: ApiError) {
  return Object.entries(fieldErrors).flatMap(([field, messages = []]) =>
    messages.map((detail) =>
      location === "body"
        ? { detail, pointer: `#/${field}` }
        : { detail, parameter: field },
    ),
  );
}
