import "server-only";
import type { AuthError } from "@supabase/supabase-js";
import { ApiError } from "@/lib/api/api-error";
import { isAuthUnavailable } from "@/lib/supabase/auth-availability";

const AUTH_ERRORS: Record<string, ApiError | undefined> = {
  // A wrong password and an unknown email get the same response. Thus login
  // does not show who has an account.
  invalid_credentials: new ApiError(
    401,
    "invalid_credentials",
    "Incorrect email or password.",
  ),
  user_already_exists: new ApiError(
    409,
    "email_taken",
    "An account with this email already exists.",
  ),
  weak_password: new ApiError(
    400,
    "weak_password",
    "Choose a stronger password, with at least 8 characters, a letter and a number.",
  ),
  over_request_rate_limit: new ApiError(
    429,
    "rate_limited",
    "Too many attempts. Try again in a few minutes.",
  ),
};

const UNAVAILABLE = new ApiError(
  503,
  "auth_unavailable",
  "We’re very busy right now. Try again in a moment.",
);

/**
 * Returns an unknown error without a change. The API logs it and sends a 500.
 */
export function mapAuthError(error: AuthError): Error {
  const known = AUTH_ERRORS[error.code ?? ""];
  if (known) return known;
  return isAuthUnavailable(error) ? UNAVAILABLE : error;
}
