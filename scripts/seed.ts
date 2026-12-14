import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types.ts";
import { readSupabaseStatus } from "./supabase-status.ts";

const DEMO_PASSWORD = "password123";
const DAY_IN_MS = 24 * 60 * 60 * 1000;
const LOCAL_HOSTS = ["127.0.0.1", "localhost"];

const STUDENTS = [
  { email: "ada@example.com", firstName: "Ada", lastName: "Nguyen" },
  { email: "sam@example.com", firstName: "Sam", lastName: "O'Brien" },
];
const REASONS = ["Exam preparation", "Essay feedback", "Subject selection"];

type Student = (typeof STUDENTS)[number];

const url = readSupabaseStatus("API_URL");

// Demo accounts have a published password, so they must never reach production.
if (!LOCAL_HOSTS.includes(new URL(url).hostname)) {
  throw new Error(`Refusing to seed a non-local database: ${url}`);
}

function connect(key: string) {
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function signUp(email: string) {
  const client = connect(readSupabaseStatus("PUBLISHABLE_KEY"));
  const { data, error } = await client.auth.signUp({
    email,
    password: DEMO_PASSWORD,
  });
  if (error) throw error;
  if (!data.user) throw new Error(`Could not create ${email}`);
  return { client, userId: data.user.id };
}

async function seedAdmin() {
  const { userId } = await signUp("admin@example.com");
  const userRoles = connect(readSupabaseStatus("SECRET_KEY")).from(
    "user_roles",
  );
  const added = await userRoles.insert({ user_id: userId, role_key: "admin" });
  if (added.error) throw added.error;
  const removed = await userRoles
    .delete()
    .match({ user_id: userId, role_key: "student" });
  if (removed.error) throw removed.error;
}

/** Books as the student, so seed data passes the same rules as real data. */
async function seedStudent({ email, firstName, lastName }: Student) {
  const { client } = await signUp(email);
  const bookings = REASONS.map((reason, index) => ({
    first_name: firstName,
    last_name: lastName,
    reason,
    scheduled_at: new Date(Date.now() + (index + 1) * DAY_IN_MS).toISOString(),
  }));
  const { error } = await client.from("consultations").insert(bookings);
  if (error) throw error;
}

await seedAdmin();
await Promise.all(STUDENTS.map(seedStudent));
console.log(
  `Created admin@example.com, ${STUDENTS.map((s) => s.email).join(", ")}`,
);
console.log(`Password for all: ${DEMO_PASSWORD}`);
