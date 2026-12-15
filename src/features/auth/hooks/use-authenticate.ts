import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api/client";

/** Logs in or signs up. Then opens the home page of the user. */
export function useAuthenticate(path: "/auth/login" | "/auth/signup") {
  const router = useRouter();
  return async (body: object) => {
    await apiFetch(path, { method: "POST", body });
    router.replace("/");
    router.refresh();
  };
}
