import { connection } from "next/server";
import { Suspense } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { TaskForm } from "@/features/tasks/task-form";
import { TodayAgenda } from "@/features/today/today-agenda";
import { getTodayPageData } from "@/features/today/queries";

export default function TodayPage() {
  return (
    <Suspense
      fallback={<p className="p-6 text-muted-foreground">Cargando agenda…</p>}
    >
      <TodayContent />
    </Suspense>
  );
}

async function TodayContent() {
  await connection();
  const result = await getTodayPageData();

  return (
    <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-8 px-4 pt-8 pb-44 sm:px-6 md:px-10 md:py-12">
      <header className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-[2rem]">
            Hoy
          </h1>
          <p className="max-w-xl text-base text-muted-foreground">
            Un espacio para decidir qué merece tu atención.
          </p>
        </div>
        <TaskForm
          labels={result.ok ? result.data.labels : []}
          className="shrink-0"
        />
      </header>

      {result.ok ? (
        <TodayAgenda data={result.data} />
      ) : (
        <Alert variant="destructive">
          <AlertTitle>No se pudo cargar Hoy</AlertTitle>
          <AlertDescription>{result.message}</AlertDescription>
        </Alert>
      )}

      <div className="fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 md:static md:mx-auto md:mt-0 md:flex md:w-fit">
        <TaskForm
          labels={result.ok ? result.data.labels : []}
          className="w-full md:min-w-64"
        />
      </div>
    </div>
  );
}
