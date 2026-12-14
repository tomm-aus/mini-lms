import "server-only";

const isDevelopment = process.env.NODE_ENV === "development";

/**
 * Limits what a page can load and run. Inline scripts need this request's
 * nonce, which an injected script cannot know.
 */
export function buildContentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'self'",
    // React needs eval for its error messages in development only.
    `script-src 'self' 'nonce-${nonce}'${isDevelopment ? " 'unsafe-eval'" : ""}`,
    // Menus, dialogs and toasts set their position with inline styles.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // Stops other sites embedding the app to trick users into clicking.
    "frame-ancestors 'none'",
  ].join("; ");
}
