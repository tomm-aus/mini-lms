import { describe, expect, it } from "vitest";
import { Browser, NAME, PASSWORD, signUp } from "../support/browser";

describe("auth API", () => {
  it("signs up with a session page scripts cannot read", async () => {
    const { response } = await new Browser().post("/api/v1/auth/signup", {
      ...NAME,
      email: `${crypto.randomUUID()}@example.com`,
      password: PASSWORD,
    });
    const cookies = response.headers.getSetCookie();

    expect(response.status).toBe(201);
    expect(cookies.length).toBeGreaterThan(0);
    cookies.forEach((cookie) => {
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/SameSite=lax/i);
    });
  });

  it("logs in, then logs out and clears the session", async () => {
    const { email } = await signUp();
    const browser = new Browser();
    const login = await browser.post("/api/v1/auth/login", {
      email,
      password: PASSWORD,
    });
    expect(login.response.status).toBe(200);
    expect(browser.hasSession()).toBe(true);

    const logout = await browser.request("/api/v1/auth/logout", {
      method: "POST",
    });
    expect(logout.response.status).toBe(204);
    expect(browser.hasSession()).toBe(false);
  });

  it("asks for a new login once a session has ended", async () => {
    const { browser } = await signUp();
    const copied = browser.copy();
    await browser.request("/api/v1/auth/logout", { method: "POST" });

    const api = await copied.request("/api/v1/consultations");
    const dashboard = await copied.request("/dashboard");
    const login = await copied.request("/login");
    expect(api.response.status).toBe(401);
    expect(dashboard.response.headers.get("location")).toContain("/login");
    expect(login.response.status).toBe(200);
  });

  it("does not reveal whether an email has an account", async () => {
    const { email } = await signUp();
    const attempt = (address: string) =>
      new Browser().post("/api/v1/auth/login", {
        email: address,
        password: "wrong-password",
      });
    const known = await attempt(email);
    const unknown = await attempt("nobody@example.com");

    expect(known.response.status).toBe(401);
    expect(unknown.response.status).toBe(401);
    // Only the request ID in "instance" can be different.
    expect({ ...known.json, instance: null }).toEqual({
      ...unknown.json,
      instance: null,
    });
  });

  it.each([null, "https://evil.example"])(
    "rejects a request from origin %s",
    async (origin) => {
      const { response } = await new Browser().request("/api/v1/auth/login", {
        method: "POST",
        body: {},
        origin,
      });
      expect(response.status).toBe(403);
    },
  );

  it("rejects malformed JSON", async () => {
    const { response, json } = await new Browser().request(
      "/api/v1/auth/login",
      {
        method: "POST",
        rawBody: "{",
      },
    );
    expect(response.status).toBe(400);
    expect(json.type).toMatch(/#invalid_json$/);
    expect(response.headers.get("content-type")).toBe(
      "application/problem+json",
    );
  });

  it("refuses a body that is too large", async () => {
    const { response, json } = await new Browser().post("/api/v1/auth/login", {
      email: "ada@example.com",
      password: "a".repeat(20_000),
    });
    expect(response.status).toBe(413);
    expect(json.type).toMatch(/#content_too_large$/);
  });

  it("answers an unknown API path with a problem", async () => {
    const { response, json } = await new Browser().request("/api/v1/nothing");
    expect(response.status).toBe(404);
    expect(json.type).toMatch(/#route_not_found$/);
  });

  it("explains which fields are invalid", async () => {
    const { response, json } = await new Browser().post("/api/v1/auth/signup", {
      ...NAME,
      firstName: " ",
      email: "ada@example.com",
      password: "1234567",
    });
    expect(response.status).toBe(400);
    const pointers = json.errors.map(
      ({ pointer }: { pointer: string }) => pointer,
    );
    expect([...new Set(pointers)].sort()).toEqual([
      "#/firstName",
      "#/password",
    ]);
  });

  it("redirects logged-out page visits to login", async () => {
    const { response } = await new Browser().request("/dashboard");
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/login");
  });
});
