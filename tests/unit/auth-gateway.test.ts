import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createGateway } from "../../supabase/functions/auth-gateway/handler";

const gateway = createGateway({
  authUrl: "https://auth.example/auth/v1",
  secretKey: "supabase-key",
  gatewaySecret: "shared-secret",
});
const LOGIN = "/token?grant_type=password";

describe("auth gateway", () => {
  const authFetch = vi.fn();
  beforeEach(() => {
    authFetch.mockImplementation(async () => Response.json({ ok: true }));
    vi.stubGlobal("fetch", authFetch);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    authFetch.mockReset();
  });

  const call = (path: string, secret = "shared-secret", method = "POST") =>
    gateway(
      new Request(`https://project.example/auth-gateway${path}`, {
        method,
        headers: { "x-gateway-secret": secret, "x-user-ip": "198.51.100.1" },
        body: method === "POST" ? "{}" : undefined,
      }),
    );

  it("adds the key and the user's IP", async () => {
    const response = await call(LOGIN);
    const [url, { headers }] = authFetch.mock.calls[0];
    expect(response.status).toBe(200);
    expect(url).toBe("https://auth.example/auth/v1/token?grant_type=password");
    expect(headers.get("apikey")).toBe("supabase-key");
    expect(headers.get("sb-forwarded-for")).toBe("198.51.100.1");
  });

  it.each(["", "wrong"])("refuses the secret '%s'", async (secret) => {
    expect((await call(LOGIN, secret)).status).toBe(403);
    expect(authFetch).not.toHaveBeenCalled();
  });

  it.each([
    "/admin/users",
    "/signup/../admin/users",
    "/token?grant_type=id_token",
    "/token?grant_type=password&grant_type=x",
    "/user",
  ])("does not forward %s", async (path) => {
    expect((await call(path)).status).toBe(404);
    expect(authFetch).not.toHaveBeenCalled();
  });

  it("only accepts POST", async () => {
    expect((await call("/signup", "shared-secret", "GET")).status).toBe(404);
  });
});
