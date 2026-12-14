import { describe, expect, it } from "vitest";
import { signUp, signUpAdmin } from "../support/browser";

describe("page access", () => {
  it("hides admin pages from students", async () => {
    const { browser } = await signUp();
    const root = await browser.request("/admin");
    const list = await browser.request("/admin/consultations");
    expect(root.response.status).toBe(404);
    expect(list.response.status).toBe(404);
  });

  it("sends admins from /admin to the consultations list", async () => {
    const { browser } = await signUpAdmin();
    const root = await browser.request("/admin");
    const list = await browser.request("/admin/consultations");
    const dashboard = await browser.request("/dashboard");
    expect(root.response.headers.get("location")).toContain(
      "/admin/consultations",
    );
    expect(list.response.status).toBe(200);
    expect(dashboard.response.status).toBe(404);
  });
});
