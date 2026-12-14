export type FieldErrors = Record<string, string[] | undefined>;

export interface ApiErrorBody {
  error: { code: string; message: string; fieldErrors?: FieldErrors };
}

/** An expected failure that is safe to show to the caller. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors?: FieldErrors;

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors?: FieldErrors,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}
