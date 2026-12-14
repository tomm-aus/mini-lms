"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/form-error";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api/client";
import { showApiError } from "@/lib/forms";
import { loginSchema, signupSchema, type Credentials } from "../schemas";

const MODES = {
  login: {
    title: "Log in",
    schema: loginSchema,
    passwordAutoComplete: "current-password",
    alternative: { href: "/signup", label: "Create an account" },
  },
  signup: {
    title: "Create an account",
    schema: signupSchema,
    passwordAutoComplete: "new-password",
    alternative: { href: "/login", label: "Log in instead" },
  },
} as const;

interface CredentialsFormProps {
  mode: keyof typeof MODES;
}

export function CredentialsForm({ mode }: CredentialsFormProps) {
  const { title, schema, passwordAutoComplete, alternative } = MODES[mode];
  const router = useRouter();
  const { register, handleSubmit, setError, formState } = useForm<Credentials>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async (credentials) => {
    try {
      await apiFetch(`/api/auth/${mode}`, {
        method: "POST",
        body: credentials,
      });
      router.replace("/");
      router.refresh();
    } catch (error) {
      showApiError(error, setError);
    }
  });

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1 className="text-2xl">{title}</h1>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* method="post" keeps passwords out of the URL if sent before hydration. */}
        <form method="post" onSubmit={submit} className="grid gap-4" noValidate>
          <FormField label="Email" error={errors.email?.message}>
            {(control) => (
              <Input
                {...control}
                type="email"
                autoComplete="email"
                {...register("email")}
              />
            )}
          </FormField>
          <FormField label="Password" error={errors.password?.message}>
            {(control) => (
              <Input
                {...control}
                type="password"
                autoComplete={passwordAutoComplete}
                {...register("password")}
              />
            )}
          </FormField>
          <FormError message={errors.root?.message} />
          <Button type="submit" disabled={isSubmitting}>
            {title}
          </Button>
          <Link
            href={alternative.href}
            className="text-center text-sm underline underline-offset-4"
          >
            {alternative.label}
          </Link>
        </form>
      </CardContent>
    </Card>
  );
}
