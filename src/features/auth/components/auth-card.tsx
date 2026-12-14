import Link from "next/link";
import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AuthCardProps {
  title: string;
  alternative: { href: string; label: string };
  children: ReactNode;
}

export function AuthCard({ title, alternative, children }: AuthCardProps) {
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>
          <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        {children}
        <Link
          href={alternative.href}
          className="justify-self-center text-sm underline underline-offset-4"
        >
          {alternative.label}
        </Link>
      </CardContent>
    </Card>
  );
}
