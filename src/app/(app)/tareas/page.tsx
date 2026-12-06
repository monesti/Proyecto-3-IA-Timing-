import { connection } from "next/server";
import { Suspense } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { TaskList } from "@/features/tasks/task-list";
import { TaskForm } from "@/features/tasks/task-form";
import { getTaskPageData } from "@/features/tasks/queries";

export default function TasksPage() {
  return (
    <Suspense fallback={<p className="p-6 text-muted-foreground">Cargando tareas…</p>}>
      <TasksContent />
    </Suspense>
  );
}

async function TasksContent() {
  await connection();
  const result = await getTaskPageData();

  return (
    <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-8 px-4 py-8 sm:px-6 md:px-10 md:py-12">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-[2rem]">
            Tareas
          </h1>
          <p className="max-w-xl text-base text-muted-foreground">
            Organiza tus pendientes, prioridades y fechas límite.
          </p>
        </div>
        <TaskForm
          labels={result.ok ? result.labels : []}
          className="w-full sm:w-auto"
        />
      </header>

      {result.ok ? (
        <TaskList tasks={result.tasks} labels={result.labels} />
      ) : (
        <Alert variant="destructive">
          <AlertTitle>No se pudieron cargar las tareas</AlertTitle>
          <AlertDescription>{result.message}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
