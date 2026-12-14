import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api/client";

/** Logs in or signs up, then opens the user's home page. */
export function useAuthenticate(path: "/api/auth/login" | "/api/auth/signup") {
  const router = useRouter();
  return async (body: object) => {
    await apiFetch(path, { method: "POST", body });
    router.replace("/");
    router.refresh();
  };
}
