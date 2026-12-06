import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";

test.describe.configure({ mode: "serial" });

let taskIds: string[] = [];
let labelIds: string[] = [];
let independentEventTitles: string[] = [];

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
  await page.goto("/acceso");
  await page.getByLabel("Correo electrónico").fill(getTestCredentials().email);
  await page.getByLabel("Contraseña").fill(getTestCredentials().password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page.getByRole("heading", { name: "Hoy", exact: true })).toBeVisible();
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
  const { data, error } = await client.auth.signInWithPassword(
    getTestCredentials(),
  );
  if (error || !data.user) {
    throw new Error("No se pudo iniciar la cuenta de prueba de analíticas.");
  }
  return client;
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

async function createTask(
  client: Awaited<ReturnType<typeof createUserClient>>,
  task: {
    title: string;
    status?: "pending" | "completed";
    archived?: boolean;
    dueDate?: string;
    priority?: "high" | "medium" | "low";
    estimatedMinutes?: number;
  },
) {
  const { data, error } = await client
    .from("tasks")
    .insert({
      title: task.title,
      status: task.status ?? "pending",
      archived_at: task.archived ? new Date().toISOString() : null,
      due_date: task.dueDate ?? null,
      priority: task.priority ?? "high",
      estimated_minutes: task.estimatedMinutes ?? 60,
    })
    .select("id")
    .single();
  if (error || !data) {
    throw new Error("No se pudo preparar la tarea de analíticas.");
  }
  taskIds.push(data.id);
  return data.id;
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
    throw new Error("No se pudo preparar un bloque de analíticas.");
  }
  if (!block.taskId) {
    independentEventTitles.push(block.title);
  }
}

async function insertSession(
  client: Awaited<ReturnType<typeof createUserClient>>,
  session: {
    taskId: string;
    localStartDate: string;
    startedAt: string;
    endedAt: string | null;
  },
) {
  const { error } = await client.from("timer_sessions").insert({
    task_id: session.taskId,
    local_start_date: session.localStartDate,
    started_at: session.startedAt,
    ended_at: session.endedAt,
  });
  if (error) {
    throw new Error("No se pudo preparar una sesión de analíticas.");
  }
}

async function addLabel(
  client: Awaited<ReturnType<typeof createUserClient>>,
  taskId: string,
  name: string,
) {
  const { data: label, error: labelError } = await client
    .from("labels")
    .insert({ name })
    .select("id")
    .single();
  if (labelError || !label) {
    throw new Error("No se pudo preparar la etiqueta de analíticas.");
  }
  labelIds.push(label.id);

  const { error } = await client.from("task_labels").insert({
    task_id: taskId,
    label_id: label.id,
  });
  if (error) {
    throw new Error("No se pudo asociar la etiqueta de analíticas.");
  }
}

async function cleanupTestData() {
  const client = await createUserClient();
  if (independentEventTitles.length > 0) {
    const { error } = await client
      .from("calendar_blocks")
      .delete()
      .in("title", independentEventTitles);
    if (error) {
      throw new Error("No se pudieron limpiar los eventos de analíticas.");
    }
  }

  if (taskIds.length > 0) {
    const { error: sessionError } = await client
      .from("timer_sessions")
      .delete()
      .in("task_id", taskIds);
    if (sessionError) {
      throw new Error("No se pudieron limpiar las sesiones de analíticas.");
    }

    const { error: blockError } = await client
      .from("calendar_blocks")
      .delete()
      .in("task_id", taskIds);
    if (blockError) {
      throw new Error("No se pudieron limpiar los bloques de analíticas.");
    }

    if (labelIds.length > 0) {
      const { error: relationError } = await client
        .from("task_labels")
        .delete()
        .in("task_id", taskIds);
      if (relationError) {
        throw new Error("No se pudieron limpiar las relaciones de etiquetas.");
      }
      const { error: labelError } = await client
        .from("labels")
        .delete()
        .in("id", labelIds);
      if (labelError) {
        throw new Error("No se pudieron limpiar las etiquetas de analíticas.");
      }
    }

    const { error: taskError } = await client
      .from("tasks")
      .delete()
      .in("id", taskIds);
    if (taskError) {
      throw new Error("No se pudieron limpiar las tareas de analíticas.");
    }
  }
}

test.beforeEach(async ({ page }) => {
  taskIds = [];
  labelIds = [];
  independentEventTitles = [];
  await signIn(page);
});

test.afterEach(async () => {
  await cleanupTestData();
});

test("cambia entre día y semana con fechas locales y rango lunes a domingo", async ({
  page,
}) => {
  await page.goto("/analiticas");
  const date = await localDateInBrowser(page);
  await expect(page.getByLabel("Fecha local")).toHaveValue(date);

  await page.getByRole("combobox", { name: "Período" }).click();
  await page.getByRole("option", { name: "Día", exact: true }).click();
  await expect(
    page.getByText(
      new Intl.DateTimeFormat("es", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(`${date}T00:00:00`)),
      { exact: false },
    ),
  ).toBeVisible();

  await page.getByRole("combobox", { name: "Período" }).click();
  await page.getByRole("option", { name: "Semana", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Actividad diaria" })).toBeVisible();
  await expect(page.getByRole("img", { name: /minutos planificados y .*minutos reales/ })).toHaveCount(7);
});

test("suma bloques solapados, excluye eventos y separa completadas de pendientes", async ({
  page,
}) => {
  const client = await createUserClient();
  const date = "2001-02-03";
  const completeTitle = `Completada ${randomUUID()}`;
  const pendingTitle = `Pendiente ${randomUUID()}`;
  const completeId = await createTask(client, {
    title: completeTitle,
    status: "completed",
    estimatedMinutes: 45,
  });
  const pendingId = await createTask(client, {
    title: pendingTitle,
    estimatedMinutes: 90,
  });
  await insertBlock(client, {
    title: completeTitle,
    date,
    start: "10:00",
    end: "10:30",
    taskId: completeId,
  });
  await insertBlock(client, {
    title: pendingTitle,
    date,
    start: "10:15",
    end: "10:35",
    taskId: pendingId,
  });
  await insertBlock(client, {
    title: `Evento ${randomUUID()}`,
    date,
    start: "11:00",
    end: "12:00",
  });
  await insertSession(client, {
    taskId: completeId,
    localStartDate: date,
    startedAt: `${date}T08:00:00.000Z`,
    endedAt: `${date}T08:40:00.000Z`,
  });
  await insertSession(client, {
    taskId: pendingId,
    localStartDate: date,
    startedAt: `${date}T09:00:00.000Z`,
    endedAt: `${date}T09:15:00.000Z`,
  });

  await page.goto("/analiticas");
  await page.getByLabel("Fecha local").fill(date);
  await page.getByRole("combobox", { name: "Período" }).click();
  await page.getByRole("option", { name: "Día", exact: true }).click();
  await expect(
    page.getByRole("img", {
      name: /50 minutos planificados y 55 minutos reales/,
    }),
  ).toBeVisible();

  const completedRow = page.getByRole("listitem").filter({ hasText: completeTitle });
  await expect(completedRow).toContainText("Estimación total: 45 min");
  await expect(completedRow).toContainText("Real: 40 min");
  const pendingRow = page.getByRole("listitem").filter({ hasText: pendingTitle });
  await expect(pendingRow).toContainText("Avance real: 15 min de 90 min estimados");
  await expect(pendingRow.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "17",
  );
});

test("exporta extremos inclusivos, archivadas, etiquetas y sesiones sin duplicarlas", async ({
  page,
}) => {
  const client = await createUserClient();
  const date = await localDateInBrowser(page);
  const title = `Tarea "cálida", exportada ${randomUUID()}`;
  const taskId = await createTask(client, {
    title,
    status: "completed",
    archived: true,
    dueDate: date,
    estimatedMinutes: 75,
  });
  await addLabel(client, taskId, "física, café");
  await insertBlock(client, {
    title,
    date,
    start: "10:00",
    end: "10:20",
    taskId,
  });
  await insertSession(client, {
    taskId,
    localStartDate: date,
    startedAt: `${date}T23:30:00.000Z`,
    endedAt: nextDate(`${date}T00:00:00`) + "T00:30:00.000Z",
  });

  function nextDate(localDateTime: string) {
    const date = new Date(localDateTime);
    date.setDate(date.getDate() + 1);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  await page.goto("/analiticas");
  await page.getByLabel("Fecha inicial").fill(date);
  await page.getByLabel("Fecha final").fill(date);
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar CSV" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain(`-${date}-${date}.csv`);

  const filePath = await download.path();
  if (!filePath) {
    throw new Error("No se pudo abrir el archivo CSV descargado.");
  }
  const csv = await readFile(filePath, "utf8");
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv).toContain("Título,Prioridad,Etiquetas,Fecha límite,Estado");
  expect(csv).toContain('"Tarea ""cálida"", exportada');
  expect(csv).toContain('"física, café"');
  const taskRow = csv
    .split("\r\n")
    .filter((row) => row.includes(`"${title.replaceAll('"', '""')}"`));
  expect(taskRow).toHaveLength(1);
  expect(taskRow[0]).toContain(
    `,${date},Archivada (completada),75,20,60`,
  );
  await expect(
    page.getByRole("status").filter({ hasText: "Archivo descargado con" }),
  ).toBeVisible();
});

test("los accesos rápidos cuentan hoy y rechaza fechas invertidas", async ({
  page,
}) => {
  await page.goto("/analiticas");
  const today = await localDateInBrowser(page);

  await page.getByRole("button", { name: "Últimos 7 días" }).click();
  await expect(page.getByLabel("Fecha final")).toHaveValue(today);
  const sevenDaysAgo = await page.getByLabel("Fecha inicial").inputValue();
  const sevenDate = new Date(`${sevenDaysAgo}T00:00:00`);
  const todayDate = new Date(`${today}T00:00:00`);
  expect(Math.round((todayDate.getTime() - sevenDate.getTime()) / 86_400_000)).toBe(6);

  await page.getByRole("button", { name: "Últimos 30 días" }).click();
  const thirtyDaysAgo = await page.getByLabel("Fecha inicial").inputValue();
  const thirtyDate = new Date(`${thirtyDaysAgo}T00:00:00`);
  expect(Math.round((todayDate.getTime() - thirtyDate.getTime()) / 86_400_000)).toBe(29);

  await page.getByLabel("Fecha inicial").fill(today);
  const yesterday = new Date(`${today}T00:00:00`);
  yesterday.setDate(yesterday.getDate() - 1);
  const previousDate = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;
  await page.getByLabel("Fecha final").fill(previousDate);
  await page.getByRole("button", { name: "Descargar CSV" }).click();
  await expect(
    page.getByText("La fecha inicial no puede ser posterior a la fecha final."),
  ).toBeVisible();
});

test("muestra un estado vacío cuando el rango no tiene tareas", async ({
  page,
}) => {
  await page.goto("/analiticas");
  await page.getByLabel("Fecha inicial").fill("1900-01-01");
  await page.getByLabel("Fecha final").fill("1900-01-01");
  await page.getByRole("button", { name: "Descargar CSV" }).click();
  await expect(page.getByText("No hay tareas para exportar")).toBeVisible();
});

test("se adapta a móvil y escritorio sin desbordamiento horizontal", async ({
  page,
}) => {
  await page.goto("/analiticas");
  for (const width of [390, 767, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(
      page.getByRole("heading", { name: "Analíticas", exact: true }),
    ).toBeVisible();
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
