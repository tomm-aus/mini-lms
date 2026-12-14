"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/form-error";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { showApiError } from "@/lib/forms";
import { useAuthenticate } from "../hooks/use-authenticate";
import { signupSchema } from "../schemas";
import { AuthCard } from "./auth-card";

export function SignupForm() {
  const signUp = useAuthenticate("/api/auth/signup");
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: { firstName: "", lastName: "", email: "", password: "" },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit((input) =>
    signUp(input).catch((error) => showApiError(error, setError)),
  );

  return (
    <AuthCard
      title="Create an account"
      alternative={{
        prompt: "Already have an account?",
        href: "/login",
        label: "Log in",
      }}
    >
      {/* method="post" keeps passwords out of the URL if sent before hydration. */}
      <form method="post" onSubmit={submit} className="grid gap-4" noValidate>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <FormField label="First name" error={errors.firstName?.message}>
            {(props) => (
              <Input
                {...props}
                autoComplete="given-name"
                {...register("firstName")}
              />
            )}
          </FormField>
          <FormField label="Last name" error={errors.lastName?.message}>
            {(props) => (
              <Input
                {...props}
                autoComplete="family-name"
                {...register("lastName")}
              />
            )}
          </FormField>
        </div>
        <FormField label="Email" error={errors.email?.message}>
          {(props) => (
            <Input
              {...props}
              type="email"
              autoComplete="email"
              {...register("email")}
            />
          )}
        </FormField>
        <FormField label="Password" error={errors.password?.message}>
          {(props) => (
            <Input
              {...props}
              type="password"
              autoComplete="new-password"
              {...register("password")}
            />
          )}
        </FormField>
        <FormError message={errors.root?.message} />
        <Button type="submit" disabled={isSubmitting}>
          Create account
        </Button>
      </form>
    </AuthCard>
  );
}
