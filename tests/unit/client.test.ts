import { afterEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "@/lib/api/client";

const respondWith = (response: Response) =>
  vi.stubGlobal("fetch", async () => response);

describe("apiFetch", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("throws the API's error", async () => {
    const error = { code: "unauthenticated", message: "Log in to continue." };
    respondWith(Response.json({ error }, { status: 401 }));
    await expect(apiFetch("/api/x")).rejects.toMatchObject({
      status: 401,
      ...error,
    });
  });

  it("copes with an error that is not JSON", async () => {
    respondWith(new Response("<html>", { status: 502 }));
    await expect(apiFetch("/api/x")).rejects.toMatchObject({
      status: 502,
      code: "unknown_error",
    });
  });
});
