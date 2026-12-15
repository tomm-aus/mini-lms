import "server-only";

const isDevelopment = process.env.NODE_ENV === "development";

/**
 * Limits what a page can load and run. Inline scripts need the nonce of this
 * request. An injected script cannot know the nonce.
 */
export function buildContentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'self'",
    // React needs eval for its error messages, but only in development.
    `script-src 'self' 'nonce-${nonce}'${isDevelopment ? " 'unsafe-eval'" : ""}`,
    // Menus, dialogs and toasts use inline styles for their position.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // Stops other sites from putting the app in a frame to trick users.
    "frame-ancestors 'none'",
  ].join("; ");
}
