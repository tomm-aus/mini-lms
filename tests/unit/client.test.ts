import { afterEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "@/lib/api/client";

const respondWith = (response: Response) =>
  vi.stubGlobal("fetch", async () => response);

describe("apiFetch", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads a problem and its field errors", async () => {
    const problem = {
      type: "https://example.com/problems#validation_failed",
      title: "Check the highlighted fields and try again.",
      status: 400,
      errors: [
        { pointer: "#/reason", detail: "Enter a reason" },
        { parameter: "limit", detail: "Too big" },
      ],
    };
    respondWith(Response.json(problem, { status: 400 }));
    await expect(apiFetch("/x")).rejects.toMatchObject({
      status: 400,
      message: problem.title,
      fieldErrors: { reason: ["Enter a reason"], limit: ["Too big"] },
    });
  });

  it("copes with an error that is not JSON", async () => {
    respondWith(new Response("<html>", { status: 502 }));
    await expect(apiFetch("/x")).rejects.toMatchObject({
      status: 502,
      type: "about:blank",
    });
  });

  it("sends requests to the current API version", async () => {
    const send = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", send);
    await apiFetch("/x", { method: "PATCH", body: {}, ifMatch: '"3"' });
    const [url, { headers }] = send.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("/api/v1/x");
    expect(new Headers(headers).get("if-match")).toBe('"3"');
  });
});
