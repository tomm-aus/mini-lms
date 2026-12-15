import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types.ts";
import { readSupabaseStatus } from "./supabase-status.ts";

const DEMO_PASSWORD = "password123";
const LOCAL_HOSTS = ["127.0.0.1", "localhost"];

interface Person {
  email: string;
  firstName: string;
  lastName: string;
}

const ADMIN: Person = {
  email: "admin@example.com",
  firstName: "Alex",
  lastName: "Admin",
};
const STUDENTS: Person[] = [
  { email: "ada@example.com", firstName: "Ada", lastName: "Nguyen" },
  { email: "sam@example.com", firstName: "Sam", lastName: "O'Brien" },
];
const REASONS = ["Exam preparation", "Essay feedback", "Subject selection"];

const url = readSupabaseStatus("API_URL");

// Everyone knows the password of the demo accounts. Do not use this script in
// production.
if (!LOCAL_HOSTS.includes(new URL(url).hostname)) {
  throw new Error(`Refusing to seed a non-local database: ${url}`);
}

function connect(key: string) {
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function signUp({ email, firstName, lastName }: Person) {
  const client = connect(readSupabaseStatus("PUBLISHABLE_KEY"));
  const { data, error } = await client.auth.signUp({
    email,
    password: DEMO_PASSWORD,
    options: { data: { first_name: firstName, last_name: lastName } },
  });
  if (error) throw error;
  if (!data.user) throw new Error(`Could not create ${email}`);
  return { client, userId: data.user.id };
}

async function seedAdmin() {
  const { userId } = await signUp(ADMIN);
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

function daysFromNowAtFour(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(16, 0, 0, 0);
  return date.toISOString();
}

/**
 * Books as the student. Thus the demo data obeys the same rules as real data.
 */
async function seedStudent(student: Person) {
  const { client } = await signUp(student);
  const bookings = REASONS.map((reason, index) => ({
    first_name: student.firstName,
    last_name: student.lastName,
    reason,
    scheduled_at: daysFromNowAtFour(index + 1),
  }));
  const { error } = await client.from("consultations").insert(bookings);
  if (error) throw error;
}

await seedAdmin();
await Promise.all(STUDENTS.map(seedStudent));
console.log(
  `Created ${ADMIN.email}, ${STUDENTS.map((s) => s.email).join(", ")}`,
);
console.log(`Password for all: ${DEMO_PASSWORD}`);
