import { Suspense } from "react";
import Link from "next/link";
import { Clock3 } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { AuthForm } from "@/features/auth/auth-form";

export default function AccessPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-4 py-10">
      <div className="flex w-full max-w-md flex-col gap-6">
        <Link
          href="/acceso"
          className="inline-flex w-fit items-center gap-3 rounded-md text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          aria-label="Timing"
        >
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Clock3 aria-hidden="true" />
          </span>
          <span className="text-xl font-semibold tracking-tight">Timing</span>
        </Link>

        <Card className="border-border bg-card shadow-none">
          <CardHeader className="gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              Tu tiempo, en orden
            </h1>
            <CardDescription className="text-base leading-6">
              Accede para organizar tus tareas y medir tu tiempo de foco.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Suspense
              fallback={
                <p className="py-4 text-sm text-muted-foreground">
                  Cargando acceso…
                </p>
              }
            >
              <AuthForm />
            </Suspense>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
