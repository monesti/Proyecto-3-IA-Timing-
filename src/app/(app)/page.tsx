import { CalendarDays, Clock3 } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { TaskForm } from "@/features/tasks/task-form";
import { getTaskLabels } from "@/features/tasks/queries";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Home() {
  return (
    <Suspense fallback={<p className="p-6 text-muted-foreground">Cargando agenda…</p>}>
      <TodayContent />
    </Suspense>
  );
}

async function TodayContent() {
  await connection();
  const labelsResult = await getTaskLabels();
  const labels = labelsResult.ok ? labelsResult.labels : [];

  return (
    <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-10 px-4 pt-8 pb-44 sm:px-6 md:px-10 md:py-12">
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
          {!labelsResult.ok && (
            <Alert variant="destructive">
              <AlertDescription>
                No se pudieron cargar tus etiquetas guardadas. Puedes escribir
                etiquetas nuevas al crear una tarea.
              </AlertDescription>
            </Alert>
          )}
        </section>

        <div className="fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 md:static md:mx-auto md:mt-0 md:flex md:w-fit">
          <TaskForm
            labels={labels}
            className="w-full md:min-w-64"
          />
        </div>
    </div>
  );
}
