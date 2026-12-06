import { connection } from "next/server";
import { Suspense } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { WeekAgenda } from "@/features/calendar/week-agenda";
import { getCalendarTasks } from "@/features/calendar/queries";

export default function CalendarPage() {
  return (
    <Suspense
      fallback={<p className="p-6 text-muted-foreground">Cargando calendario…</p>}
    >
      <CalendarContent />
    </Suspense>
  );
}

async function CalendarContent() {
  await connection();
  const taskResult = await getCalendarTasks();

  return (
    <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-5">
      {!taskResult.ok && (
        <Alert variant="destructive" className="mx-4 mt-6 sm:mx-6 md:mx-8">
          <AlertTitle>No se pudieron cargar las tareas</AlertTitle>
          <AlertDescription>{taskResult.message}</AlertDescription>
        </Alert>
      )}
      <WeekAgenda tasks={taskResult.ok ? taskResult.tasks : []} />
    </div>
  );
}
