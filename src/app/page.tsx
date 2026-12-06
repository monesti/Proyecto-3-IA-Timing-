import { CalendarDays, Clock3 } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Home() {
  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6 md:px-10 md:py-12">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-[2rem]">
            Hoy
          </h1>
          <p className="max-w-xl text-base text-muted-foreground">
            Un espacio para decidir qué merece tu atención.
          </p>
        </header>

        <section
          aria-labelledby="agenda-heading"
          className="flex flex-col gap-5"
        >
          <div className="flex flex-col gap-1">
            <h2
              id="agenda-heading"
              className="text-xl font-semibold tracking-tight"
            >
              Tu agenda
            </h2>
            <p className="text-sm text-muted-foreground">
              El día se ordena cuando eliges por dónde empezar.
            </p>
          </div>

          <Card className="border-border bg-card shadow-none">
            <CardHeader className="gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl bg-secondary text-foreground">
                <CalendarDays aria-hidden="true" />
              </span>
              <CardTitle className="text-lg">Tu día empieza aquí</CardTitle>
              <CardDescription className="max-w-lg text-sm leading-6">
                Las tareas que planifiques aparecerán en esta agenda para que
                puedas dedicarles tiempo con intención.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex items-center gap-2 border-t border-border pt-4 text-sm text-muted-foreground">
              <Clock3 aria-hidden="true" />
              <span>Tu próxima sesión de foco aparecerá aquí.</span>
            </CardContent>
          </Card>
        </section>
      </div>
    </AppShell>
  );
}
