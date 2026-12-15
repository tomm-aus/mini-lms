import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AuthCardProps {
  title: string;
  /** A link to the other form. */
  alternative: { prompt: string; href: string; label: string };
  children: ReactNode;
}

export function AuthCard({ title, alternative, children }: AuthCardProps) {
  return (
    <Card className="w-full max-w-md shadow-md">
      <CardHeader>
        <CardTitle>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">
            {title}
          </h1>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-5">
        {children}
        <div className="grid gap-3 border-t pt-5 text-center">
          <p className="text-sm text-muted-foreground">{alternative.prompt}</p>
          <Button asChild variant="outline">
            <Link href={alternative.href}>{alternative.label}</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
