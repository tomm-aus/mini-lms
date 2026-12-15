import { randomUUID } from "node:crypto";
import { grantRole, revokeRole } from "./database";

export const baseUrl = process.env.APP_URL ?? "http://localhost:3000";
export const PASSWORD = "password123";
export const NAME = { firstName: "Ada", lastName: "Lovelace" };

interface RequestOptions {
  method?: string;
  body?: unknown;
  rawBody?: string;
  origin?: string | null;
  ifMatch?: string | null;
}

/** A small browser. It keeps cookies and sends the Origin header. */
export class Browser {
  private cookies = new Map<string, string>();

  async request(path: string, options: RequestOptions = {}) {
    const {
      method = "GET",
      body,
      rawBody,
      origin = baseUrl,
      ifMatch,
    } = options;
    const headers = new Headers({ "Content-Type": "application/json" });
    if (origin) headers.set("Origin", origin);
    if (ifMatch) headers.set("If-Match", ifMatch);
    headers.set("Cookie", this.cookieHeader());

    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)),
      redirect: "manual",
    });
    response.headers.getSetCookie().forEach((cookie) => this.store(cookie));

    const text = await response.text();
    const isJson = response.headers.get("content-type")?.includes("json");
    return { response, text, json: isJson ? JSON.parse(text) : null };
  }

  post(path: string, body: unknown) {
    return this.request(path, { method: "POST", body });
  }

  patch(path: string, body: unknown, ifMatch: string | null) {
    return this.request(path, { method: "PATCH", body, ifMatch });
  }

  /** A second browser with the same cookies, as if an attacker copied them. */
  copy(): Browser {
    const browser = new Browser();
    browser.cookies = new Map(this.cookies);
    return browser;
  }

  hasSession(): boolean {
    return this.cookies.size > 0;
  }

  private cookieHeader(): string {
    return [...this.cookies]
      .map(([name, value]) => `${name}=${value}`)
      .join("; ");
  }

  private store(cookie: string): void {
    const [pair] = cookie.split(";");
    const separator = pair.indexOf("=");
    const name = pair.slice(0, separator);
    const value = pair.slice(separator + 1);
    if (value === "") {
      this.cookies.delete(name);
      return;
    }
    this.cookies.set(name, value);
  }
}

export async function signUp() {
  const browser = new Browser();
  const email = `${randomUUID()}@example.com`;
  const { response, json } = await browser.post("/api/v1/auth/signup", {
    ...NAME,
    email,
    password: PASSWORD,
  });
  if (response.status !== 201) throw new Error(JSON.stringify(json));
  return { browser, email, id: json.data.id as string };
}

export async function signUpAdmin() {
  const admin = await signUp();
  await grantRole(admin.id, "admin");
  await revokeRole(admin.id, "student");
  return admin;
}
