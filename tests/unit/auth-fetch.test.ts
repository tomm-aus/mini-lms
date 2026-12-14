import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const SUPABASE = "https://project.supabase.co";
const LOGIN = `${SUPABASE}/auth/v1/token?grant_type=password`;
const GATEWAY_LOGIN = `${SUPABASE}/functions/v1/auth-gateway/token?grant_type=password`;

describe("createAuthFetch", () => {
  const send = vi.fn();
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("SUPABASE_URL", SUPABASE);
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "key");
    vi.stubEnv("AUTH_GATEWAY_SECRET", "a".repeat(32));
    send.mockReset().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", send);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const request = async (url: string, forwardedFor = "") => {
    const { createAuthFetch } = await import("@/lib/supabase/auth-gateway");
    const headers = new Headers({ "x-forwarded-for": forwardedFor });
    await createAuthFetch(headers)(url, { method: "POST" });
    const [sentTo, init] = send.mock.calls[0];
    return { sentTo, ip: new Headers(init.headers).get("x-user-ip") };
  };

  it("sends login to the gateway with the load balancer's IP", async () => {
    const { sentTo, ip } = await request(LOGIN, "1.1.1.1, 198.51.100.1");
    expect(sentTo).toBe(GATEWAY_LOGIN);
    expect(ip).toBe("198.51.100.1");
  });

  it("leaves out an address that is not an IP", async () => {
    expect((await request(LOGIN, "unknown")).ip).toBeNull();
  });

  it.each(["/auth/v1/logout", "/rest/v1/consultations"])(
    "never sends the secret to %s",
    async (path) => {
      const { sentTo } = await request(`${SUPABASE}${path}`);
      expect(sentTo).toBe(`${SUPABASE}${path}`);
      expect(JSON.stringify(send.mock.calls)).not.toContain("aaaa");
    },
  );

  it("goes straight to Supabase without a secret", async () => {
    vi.stubEnv("AUTH_GATEWAY_SECRET", "");
    expect((await request(LOGIN)).sentTo).toBe(LOGIN);
  });

  it("treats a refused secret as an outage", async () => {
    send.mockResolvedValue(new Response(null, { status: 403 }));
    await expect(request(LOGIN)).rejects.toThrow("refused");
  });
});
