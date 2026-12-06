import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

test.describe.configure({ mode: "serial" });

let taskTitles: string[] = [];
let eventTitles: string[] = [];

function getTestCredentials() {
  const email = process.env.SUPABASE_TEST_USER_A_EMAIL;
  const password = process.env.SUPABASE_TEST_USER_A_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "Completa SUPABASE_TEST_USER_A_EMAIL y SUPABASE_TEST_USER_A_PASSWORD en .env.local para estas pruebas.",
    );
  }

  return { email, password };
}

async function signIn(page: Page) {
  const credentials = getTestCredentials();

  await page.goto("/acceso");
  await page.getByLabel("Correo electrónico").fill(credentials.email);
  await page.getByLabel("Contraseña").fill(credentials.password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(
    page.getByRole("heading", { name: "Hoy", exact: true }),
  ).toBeVisible();
}

async function createTask(
  page: Page,
  task: {
    title: string;
    priority?: "Alta" | "Media" | "Baja";
    dueDate?: string;
  },
) {
  taskTitles.push(task.title);
  await page.goto("/tareas");
  await page.getByRole("button", { name: "Nueva tarea", exact: true }).first().click();

  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Título").fill(task.title);
  await dialog.getByLabel("Estimación (minutos)").fill("25");

  if (task.priority && task.priority !== "Media") {
    await dialog.getByRole("combobox", { name: "Prioridad" }).click();
    await page.getByRole("option", { name: task.priority, exact: true }).click();
  }

  if (task.dueDate) {
    await dialog.getByLabel("Fecha límite (opcional)").fill(task.dueDate);
  }

  await dialog.getByRole("button", { name: "Crear tarea" }).click();
  await expect(dialog).toBeHidden();
}

async function createUserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Completa la configuración de Supabase para las pruebas.");
  }

  const client = createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
  const credentials = getTestCredentials();
  const { data, error } = await client.auth.signInWithPassword(credentials);
  if (error || !data.user) {
    throw new Error("No se pudo iniciar la cuenta de prueba del temporizador.");
  }

  return client;
}

async function getTaskId(title: string) {
  const client = await createUserClient();
  const { data, error } = await client
    .from("tasks")
    .select("id")
    .eq("title", title)
    .single();

  if (error || !data) {
    throw new Error("No se encontró la tarea de prueba en Supabase.");
  }

  return { client, taskId: data.id };
}

async function localDateInBrowser(page: Page) {
  return page.evaluate(() => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  });
}

function unscheduledTaskRow(page: Page, title: string) {
  return page
    .getByRole("list", { name: "Tareas pendientes sin horario" })
    .getByRole("listitem")
    .filter({ hasText: title });
}

async function insertBlock(
  client: Awaited<ReturnType<typeof createUserClient>>,
  block: {
    title: string;
    date: string;
    start: string;
    end: string;
    taskId?: string;
  },
) {
  const { error } = await client.from("calendar_blocks").insert({
    task_id: block.taskId ?? null,
    type: block.taskId ? "task" : "event",
    title: block.title,
    starts_at_local: `${block.date}T${block.start}:00`,
    ends_at_local: `${block.date}T${block.end}:00`,
  });

  if (error) {
    throw new Error("No se pudo preparar la agenda de prueba.");
  }
}

async function getSessions(
  client: Awaited<ReturnType<typeof createUserClient>>,
  taskId: string,
) {
  const { data, error } = await client
    .from("timer_sessions")
    .select("id, task_id, started_at, ended_at, local_start_date")
    .eq("task_id", taskId)
    .order("started_at");

  if (error) {
    throw new Error("No se pudieron consultar las sesiones de prueba.");
  }

  return data ?? [];
}

function elapsedSeconds(value: string | null) {
  if (!value) {
    throw new Error("No se encontró el tiempo transcurrido de la sesión.");
  }

  const [hours, minutes, seconds] = value.split(":").map(Number);
  return hours * 3600 + minutes * 60 + seconds;
}

async function cleanupTestData() {
  const client = await createUserClient();

  if (eventTitles.length > 0) {
    const { error } = await client
      .from("calendar_blocks")
      .delete()
      .in("title", eventTitles);
    if (error) {
      throw new Error("No se pudieron limpiar los eventos de prueba.");
    }
  }

  if (taskTitles.length === 0) {
    return;
  }

  const { data: tasks, error: taskQueryError } = await client
    .from("tasks")
    .select("id")
    .in("title", taskTitles);

  if (taskQueryError) {
    throw new Error("No se pudieron consultar las tareas para limpiarlas.");
  }

  const taskIds = (tasks ?? []).map((task) => task.id);
  if (taskIds.length === 0) {
    return;
  }

  const { error: sessionError } = await client
    .from("timer_sessions")
    .delete()
    .in("task_id", taskIds);
  if (sessionError) {
    throw new Error("No se pudo limpiar el historial del temporizador.");
  }

  const { error: taskError } = await client
    .from("tasks")
    .delete()
    .in("id", taskIds);
  if (taskError) {
    throw new Error("No se pudieron limpiar las tareas de prueba.");
  }
}

test.beforeEach(async ({ page }) => {
  taskTitles = [];
  eventTitles = [];
  await signIn(page);
});

test.afterEach(async () => {
  await cleanupTestData();
});

test("muestra la fecha local, ordena la agenda y diferencia tareas completadas", async ({
  page,
}) => {
  const suffix = Date.now();
  const earlyTitle = `Agenda temprano ${suffix}`;
  const completedTitle = `Agenda completada ${suffix}`;
  const eventTitle = `Evento de prueba ${suffix}`;
  const highDueFirst = `Alta vence primero ${suffix}`;
  const highDueLater = `Alta vence después ${suffix}`;
  const highNoDueDate = `Alta sin fecha ${suffix}`;
  const mediumTitle = `Media ${suffix}`;

  await createTask(page, { title: earlyTitle, priority: "Alta" });
  await createTask(page, { title: completedTitle, priority: "Media" });
  await createTask(page, {
    title: highDueFirst,
    priority: "Alta",
    dueDate: "2099-01-01",
  });
  await createTask(page, {
    title: highDueLater,
    priority: "Alta",
    dueDate: "2099-01-02",
  });
  await createTask(page, { title: highNoDueDate, priority: "Alta" });
  await createTask(page, {
    title: mediumTitle,
    priority: "Media",
    dueDate: "2099-01-01",
  });

  const client = await createUserClient();
  const completedTask = await getTaskId(completedTitle);
  const { error: completeError } = await client
    .from("tasks")
    .update({ status: "completed" })
    .eq("id", completedTask.taskId);
  if (completeError) {
    throw new Error("No se pudo preparar la tarea completada de prueba.");
  }

  const earlyTask = await getTaskId(earlyTitle);
  const localDate = await localDateInBrowser(page);
  await insertBlock(client, {
    title: earlyTitle,
    date: localDate,
    start: "09:00",
    end: "09:30",
    taskId: earlyTask.taskId,
  });
  await insertBlock(client, {
    title: eventTitle,
    date: localDate,
    start: "10:00",
    end: "10:30",
  });
  eventTitles.push(eventTitle);
  await insertBlock(client, {
    title: completedTitle,
    date: localDate,
    start: "11:00",
    end: "11:30",
    taskId: completedTask.taskId,
  });

  await page.goto("/hoy");
  await expect(page.locator("time")).toHaveAttribute("dateTime", localDate);

  const agenda = page.getByRole("list", { name: "Agenda de hoy" });
  await expect(agenda.getByText(earlyTitle, { exact: true })).toBeVisible();
  await expect(agenda.getByText(eventTitle, { exact: true })).toBeVisible();
  const agendaRows = await agenda.locator("li").allTextContents();
  expect(agendaRows.findIndex((text) => text.includes(earlyTitle))).toBeLessThan(
    agendaRows.findIndex((text) => text.includes(eventTitle)),
  );
  expect(agendaRows.findIndex((text) => text.includes(eventTitle))).toBeLessThan(
    agendaRows.findIndex((text) => text.includes(completedTitle)),
  );

  const completedRow = agenda.locator("li").filter({ hasText: completedTitle });
  await expect(completedRow.getByText("Completada", { exact: true })).toBeVisible();
  await expect(completedRow).toHaveClass(/text-muted-foreground/);

  const unscheduled = page.getByRole("list", {
    name: "Tareas pendientes sin horario",
  });
  const unscheduledRows = await unscheduled.locator("li").allTextContents();
  const firstDueIndex = unscheduledRows.findIndex((text) =>
    text.includes(highDueFirst),
  );
  const laterDueIndex = unscheduledRows.findIndex((text) =>
    text.includes(highDueLater),
  );
  const noDueDateIndex = unscheduledRows.findIndex((text) =>
    text.includes(highNoDueDate),
  );
  const mediumIndex = unscheduledRows.findIndex((text) =>
    text.includes(mediumTitle),
  );
  expect(firstDueIndex).toBeGreaterThanOrEqual(0);
  expect(laterDueIndex).toBeGreaterThan(firstDueIndex);
  expect(noDueDateIndex).toBeGreaterThan(laterDueIndex);
  expect(mediumIndex).toBeGreaterThan(noDueDateIndex);
});

test("mantiene la sesión y el tiempo del servidor al recargar", async ({
  page,
}) => {
  const title = `Persistencia timer ${Date.now()}`;
  await createTask(page, { title });

  await page.goto("/hoy");
  await unscheduledTaskRow(page, title)
    .getByRole("button", { name: "Iniciar", exact: true })
    .click();
  const activeSession = page.locator('[aria-label="Sesión activa"]');
  await expect(activeSession.getByText(title, { exact: true })).toBeVisible();
  const { client, taskId } = await getTaskId(title);
  const sessionsBeforeReload = await getSessions(client, taskId);
  expect(sessionsBeforeReload).toHaveLength(1);
  const firstElapsedValue = await activeSession
    .getByLabel("Tiempo transcurrido")
    .textContent();

  await page.waitForTimeout(2200);
  await page.reload();
  const reloadedSession = page.locator('[aria-label="Sesión activa"]');
  await expect(reloadedSession.getByText(title, { exact: true })).toBeVisible();
  const elapsedAfterReload = await reloadedSession
    .getByLabel("Tiempo transcurrido")
    .textContent();
  expect(elapsedAfterReload).not.toBe(firstElapsedValue);

  const sessionsAfterReload = await getSessions(client, taskId);
  expect(sessionsAfterReload).toHaveLength(1);
  expect(sessionsAfterReload[0].id).toBe(sessionsBeforeReload[0].id);
  expect(sessionsAfterReload[0].ended_at).toBeNull();
});

test("iniciar otra tarea pausa la anterior sin perder sesiones", async ({
  page,
}) => {
  const firstTitle = `Cambio timer A ${Date.now()}`;
  const secondTitle = `Cambio timer B ${Date.now()}`;
  await createTask(page, { title: firstTitle });
  await createTask(page, { title: secondTitle });

  await page.goto("/hoy");
  await unscheduledTaskRow(page, firstTitle)
    .getByRole("button", { name: "Iniciar", exact: true })
    .click();
  await unscheduledTaskRow(page, secondTitle)
    .getByRole("button", { name: "Iniciar", exact: true })
    .click();

  const firstTask = await getTaskId(firstTitle);
  const secondTask = await getTaskId(secondTitle);
  const [firstSessions, secondSessions] = await Promise.all([
    getSessions(firstTask.client, firstTask.taskId),
    getSessions(secondTask.client, secondTask.taskId),
  ]);
  expect(firstSessions).toHaveLength(1);
  expect(firstSessions[0].ended_at).not.toBeNull();
  expect(secondSessions).toHaveLength(1);
  expect(secondSessions[0].ended_at).toBeNull();

  const { data: activeSessions, error } = await firstTask.client
    .from("timer_sessions")
    .select("id")
    .is("ended_at", null);
  expect(error).toBeNull();
  expect(activeSessions).toHaveLength(1);
});

test("pausar y reanudar conserva cada sesión", async ({ page }) => {
  const title = `Pausa y reanuda ${Date.now()}`;
  await createTask(page, { title });
  await page.goto("/hoy");

  const taskRow = unscheduledTaskRow(page, title);
  await taskRow.getByRole("button", { name: "Iniciar", exact: true }).click();
  const activeTimer = page.locator('[aria-label="Sesión activa"]');
  const elapsedDisplay = activeTimer.getByLabel("Tiempo transcurrido");
  await expect(elapsedDisplay).toBeVisible();
  await page.waitForTimeout(2200);
  const elapsedBeforePause = elapsedSeconds(await elapsedDisplay.textContent());
  await page.getByRole("button", { name: "Pausar", exact: true }).click();
  await expect(page.getByText("Temporizador pausado.", { exact: true })).toBeVisible();

  const { client, taskId } = await getTaskId(title);
  const pausedSessions = await getSessions(client, taskId);
  expect(pausedSessions).toHaveLength(1);
  expect(pausedSessions[0].ended_at).not.toBeNull();

  await unscheduledTaskRow(page, title)
    .getByRole("button", { name: "Iniciar", exact: true })
    .click();

  await expect(page.locator('[aria-label="Sesión activa"]')).toContainText(
    title,
  );
  await expect
    .poll(async () =>
      elapsedSeconds(
        await page
          .locator('[aria-label="Sesión activa"]')
          .getByLabel("Tiempo transcurrido")
          .textContent(),
      ),
    )
    .toBeGreaterThanOrEqual(elapsedBeforePause);
  await expect
    .poll(async () => (await getSessions(client, taskId)).length)
    .toBe(2);
  const resumedSessions = await getSessions(client, taskId);
  expect(resumedSessions).toHaveLength(2);
  expect(resumedSessions[0].ended_at).not.toBeNull();
  expect(resumedSessions[1].ended_at).toBeNull();
});

test("completar detiene la sesión y conserva su historial", async ({ page }) => {
  const title = `Completar timer ${Date.now()}`;
  await createTask(page, { title });
  await page.goto("/hoy");
  await unscheduledTaskRow(page, title)
    .getByRole("button", { name: "Iniciar", exact: true })
    .click();
  await page.getByRole("button", { name: "Completar", exact: true }).click();
  await expect(page.getByText("Tarea completada.", { exact: true })).toBeVisible();
  await expect(page.getByText("Sin sesión activa", { exact: true })).toBeVisible();

  const { client, taskId } = await getTaskId(title);
  const sessions = await getSessions(client, taskId);
  const { data: task, error } = await client
    .from("tasks")
    .select("status")
    .eq("id", taskId)
    .single();

  expect(error).toBeNull();
  expect(task?.status).toBe("completed");
  expect(sessions).toHaveLength(1);
  expect(sessions[0].ended_at).not.toBeNull();
});

test("sin conexión bloquea acciones y al reconectar sincroniza la agenda", async ({
  page,
}) => {
  const title = `Sin conexión ${Date.now()}`;
  await createTask(page, { title });
  await page.goto("/hoy");
  await expect(
    unscheduledTaskRow(page, title).getByRole("button", {
      name: "Iniciar",
      exact: true,
    }),
  ).toBeEnabled();

  await page.context().setOffline(true);
  await expect(page.getByText("Sin conexión a Internet")).toBeVisible();
  await expect(
    unscheduledTaskRow(page, title).getByRole("button", {
      name: "Iniciar",
      exact: true,
    }),
  ).toBeDisabled();

  await page.context().setOffline(false);
  await expect(
    page.getByText("Conexión restablecida. La agenda está sincronizada."),
  ).toBeVisible();
  await expect(
    unscheduledTaskRow(page, title).getByRole("button", {
      name: "Iniciar",
      exact: true,
    }),
  ).toBeEnabled();
});

test("los accesos superior e inferior abren Nueva tarea en escritorio y móvil", async ({
  page,
}) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/hoy");
    const triggers = page.getByRole("button", {
      name: "Nueva tarea",
      exact: true,
    });
    await expect(triggers).toHaveCount(2);

    for (const trigger of [triggers.nth(0), triggers.nth(1)]) {
      await trigger.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Cancelar" }).click();
      await expect(dialog).toBeHidden();
    }

    const dimensions = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
  }
});

test("Hoy se adapta a móvil y escritorio sin desbordamiento horizontal", async ({
  page,
}) => {
  for (const width of [1440, 390, 767, 768]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/hoy");
    await expect(
      page.getByRole("heading", { name: "Hoy", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Agenda de hoy", exact: true }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");

    const dimensions = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);

    if (width < 768) {
      await expect(
        page.getByRole("navigation", { name: "Navegación inferior" }),
      ).toBeVisible();
    } else {
      await expect(
        page.getByRole("navigation", { name: "Navegación principal" }),
      ).toBeVisible();
    }
  }
});
