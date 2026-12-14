"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/form-error";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { showApiError } from "@/lib/forms";
import { useAuthenticate } from "../hooks/use-authenticate";
import { loginSchema } from "../schemas";
import { AuthCard } from "./auth-card";

export function LoginForm() {
  const logIn = useAuthenticate("/api/auth/login");
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit((input) =>
    logIn(input).catch((error) => showApiError(error, setError)),
  );

  return (
    <AuthCard
      title="Log in"
      alternative={{
        prompt: "New here?",
        href: "/signup",
        label: "Create an account",
      }}
    >
      {/* method="post" keeps passwords out of the URL if sent before hydration. */}
      <form method="post" onSubmit={submit} className="grid gap-4" noValidate>
        <FormField label="Email" error={errors.email?.message}>
          {(props) => (
            <Input
              {...props}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...register("email")}
            />
          )}
        </FormField>
        <FormField label="Password" error={errors.password?.message}>
          {(props) => (
            <Input
              {...props}
              type="password"
              autoComplete="current-password"
              placeholder="Your password"
              {...register("password")}
            />
          )}
        </FormField>
        <FormError message={errors.root?.message} />
        <Button type="submit" disabled={isSubmitting}>
          Log in
        </Button>
      </form>
    </AuthCard>
  );
}
