import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const expiredSession = {
  access_token: "expired",
  refresh_token: "refresh",
  token_type: "bearer",
  expires_in: 3600,
  expires_at: 1,
  user: { id: "user" },
};
const encoded = Buffer.from(JSON.stringify(expiredSession)).toString(
  "base64url",
);
const COOKIE = `sb-project-auth-token=base64-${encoded}`;

describe("refreshSession", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "key");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const refreshWith = async (status: number, code: string) => {
    vi.stubGlobal("fetch", async () =>
      Response.json({ code, message: code }, { status }),
    );
    const { refreshSession } = await import("@/lib/supabase/proxy");
    const headers = { cookie: COOKIE };
    const request = new NextRequest("https://app.example/", { headers });
    const result = await refreshSession(request);
    return { ...result, cookies: result.response.headers.getSetCookie() };
  };

  it("keeps the session when Supabase is over its rate limit", async () => {
    const result = await refreshWith(429, "over_request_rate_limit");
    expect(result.status).toBe("unknown");
    expect(result.cookies).toEqual([]);
  });

  it("clears a session that can no longer be refreshed", async () => {
    const result = await refreshWith(400, "refresh_token_not_found");
    expect(result.status).toBe("none");
    expect(result.cookies.join()).toContain("Max-Age=0");
  });
});
