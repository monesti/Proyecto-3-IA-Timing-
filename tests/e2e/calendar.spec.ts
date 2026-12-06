import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

test.describe.configure({ mode: "serial" });

let taskTitles: string[] = [];
let blockTitles: string[] = [];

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
  await expect(
    page.getByRole("heading", { name: "Hoy", exact: true }),
  ).toBeVisible();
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
    throw new Error("No se pudo iniciar la cuenta de prueba del calendario.");
  }
  return client;
}

async function createTask(page: Page, title: string) {
  taskTitles.push(title);
  await page.goto("/tareas");
  await page.getByRole("button", { name: "Nueva tarea", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Título").fill(title);
  await dialog.getByLabel("Estimación (minutos)").fill("25");
  await dialog.getByRole("button", { name: "Crear tarea" }).click();
  await expect(dialog).toBeHidden();
}

async function getLocalDate(page: Page) {
  return page.evaluate(() => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  });
}

async function getMonday(page: Page) {
  return page.evaluate(() => {
    const date = new Date();
    const daysSinceMonday = (date.getDay() + 6) % 7;
    date.setDate(date.getDate() - daysSinceMonday);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  });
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

async function createEvent(
  page: Page,
  event: { title: string; date: string; start: string; end: string },
) {
  const dialog = await fillEvent(page, event);
  await dialog.getByRole("button", { name: "Crear bloque" }).click();
  await expect(dialog).toBeHidden();
  return dialog;
}

async function fillEvent(
  page: Page,
  event: { title: string; date: string; start: string; end: string },
) {
  blockTitles.push(event.title);
  await page.getByRole("button", { name: "Nuevo bloque", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nombre del evento").fill(event.title);
  await dialog
    .getByLabel("Fecha y hora de inicio")
    .fill(`${event.date}T${event.start}`);
  await dialog
    .getByLabel("Fecha y hora de fin")
    .fill(`${event.date}T${event.end}`);
  return dialog;
}

async function cleanupTestData() {
  const client = await createUserClient();
  const titles = [...taskTitles, ...blockTitles];
  if (titles.length > 0) {
    const { error: blockError } = await client
      .from("calendar_blocks")
      .delete()
      .in("title", titles);
    if (blockError) {
      throw new Error("No se pudieron limpiar los bloques del calendario.");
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
  if (taskIds.length > 0) {
    const { error } = await client.from("tasks").delete().in("id", taskIds);
    if (error) {
      throw new Error("No se pudieron limpiar las tareas de prueba.");
    }
  }
}

test.beforeEach(async ({ page }) => {
  taskTitles = [];
  blockTitles = [];
  await signIn(page);
});

test.afterEach(async () => {
  await cleanupTestData();
});

test("muestra la semana de lunes a domingo y permite navegar", async ({
  page,
}) => {
  await page.goto("/calendario");
  const monday = await getMonday(page);
  const date = new Date(`${monday}T00:00:00`);
  const sunday = new Date(date);
  sunday.setDate(sunday.getDate() + 6);
  const heading = page.getByRole("heading", { level: 2 }).first();

  await expect(heading).toContainText(String(date.getDate()));
  await expect(heading).toContainText(String(sunday.getDate()));
  const currentRange = await heading.textContent();
  await page.getByRole("button", { name: "Semana anterior" }).click();
  await expect(heading).not.toHaveText(currentRange ?? "");
  await page.getByRole("button", { name: "Semana siguiente" }).click();
  await expect(heading).toHaveText(currentRange ?? "");
  await expect(page.getByRole("heading", { name: /Lunes/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Domingo/ })).toBeVisible();
});

test("guarda un bloque de tarea asociada y la conserva al recargar", async ({
  page,
}) => {
  const title = `Calendario tarea ${randomUUID()}`;
  await createTask(page, title);
  await page.goto("/calendario");
  await page.getByRole("button", { name: "Nuevo bloque", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("combobox", { name: "Tipo de bloque" }).click();
  await page.getByRole("option", { name: "Tarea", exact: true }).click();
  await dialog.getByRole("combobox", { name: "Tarea asociada" }).click();
  await page.getByRole("option", { name: title, exact: true }).click();
  await dialog
    .getByLabel("Fecha y hora de inicio")
    .fill(`${await getLocalDate(page)}T10:00`);
  await dialog
    .getByLabel("Fecha y hora de fin")
    .fill(`${await getLocalDate(page)}T10:30`);
  await dialog.getByRole("button", { name: "Crear bloque" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(title, { exact: true })).toBeVisible();

  const { client, taskId } = await getTaskId(title);
  const { data, error } = await client
    .from("calendar_blocks")
    .select("id, task_id, type")
    .eq("title", title)
    .single();
  if (error || !data) {
    throw new Error("No se encontró el bloque de tarea de prueba.");
  }
  expect(data).toMatchObject({ task_id: taskId, type: "task" });
  const blockId = data.id;

  await page.reload();
  await expect(page.getByText(title, { exact: true })).toBeVisible();

  const taskBlock = page.getByRole("listitem").filter({ hasText: title });
  await taskBlock.getByRole("button", { name: `Editar ${title}` }).click();
  const editDialog = page.getByRole("dialog");
  await editDialog
    .getByLabel("Fecha y hora de fin")
    .fill(`${await getLocalDate(page)}T10:45`);
  await editDialog.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(editDialog).toBeHidden();

  const { data: updatedBlock, error: updateError } = await client
    .from("calendar_blocks")
    .select("ends_at_local")
    .eq("title", title)
    .single();
  expect(updateError).toBeNull();
  expect(updatedBlock?.ends_at_local).toBe(`${await getLocalDate(page)}T10:45:00`);

  await page.reload();
  const updatedTaskBlock = page.getByRole("listitem").filter({ hasText: title });
  await updatedTaskBlock.getByRole("button", { name: `Eliminar ${title}` }).click();
  const confirmation = page.getByRole("alertdialog");
  await confirmation.getByRole("button", { name: "Eliminar bloque" }).click();
  await expect(confirmation).toBeHidden();
  await expect(updatedTaskBlock).toHaveCount(0);
  const { count, error: deleteError } = await client
    .from("calendar_blocks")
    .select("id", { count: "exact", head: true })
    .eq("id", blockId);
  expect(deleteError).toBeNull();
  expect(count).toBe(0);
});

test("guarda un evento independiente sin tarea y lo ordena por hora", async ({
  page,
}) => {
  await page.goto("/calendario");
  const date = await getLocalDate(page);
  const lateTitle = `Evento tarde ${Date.now()}`;
  const earlyTitle = `Evento temprano ${Date.now()}`;
  await createEvent(page, {
    title: lateTitle,
    date,
    start: "14:00",
    end: "14:30",
  });
  await expect(page.getByText(lateTitle, { exact: true })).toBeVisible();
  await createEvent(page, {
    title: earlyTitle,
    date,
    start: "09:00",
    end: "09:30",
  });

  const client = await createUserClient();
  const { data, error } = await client
    .from("calendar_blocks")
    .select("title, task_id, type, starts_at_local, ends_at_local")
    .in("title", [lateTitle, earlyTitle]);
  expect(error).toBeNull();
  expect(data).toHaveLength(2);
  expect(data?.every((block) => block.task_id === null && block.type === "event"))
    .toBe(true);

  const agenda = page.getByRole("region", { name: "Agenda semanal" });
  const blockTexts = await agenda.locator("li").allTextContents();
  expect(blockTexts.findIndex((text) => text.includes(earlyTitle))).toBeLessThan(
    blockTexts.findIndex((text) => text.includes(lateTitle)),
  );

  await page.reload();
  await expect(page.getByText(earlyTitle, { exact: true })).toBeVisible();
  await expect(page.getByText(lateTitle, { exact: true })).toBeVisible();
});

test("avisa si hay solapamiento, pero guarda ambos bloques y sus horas", async ({
  page,
}) => {
  await page.goto("/calendario");
  const date = await getLocalDate(page);
  const firstTitle = `Solapamiento A ${Date.now()}`;
  const secondTitle = `Solapamiento B ${Date.now()}`;
  await createEvent(page, {
    title: firstTitle,
    date,
    start: "11:00",
    end: "12:00",
  });
  const dialog = await fillEvent(page, {
    title: secondTitle,
    date,
    start: "11:30",
    end: "12:30",
  });

  await expect(
    dialog.getByText("Este horario se solapa con otro bloque"),
  ).toBeVisible();
  await expect(dialog.getByText(firstTitle)).toBeVisible();
  await dialog.getByRole("button", { name: "Crear bloque" }).click();
  await expect(dialog).toBeHidden();
  await expect(
    page.getByText("Bloque guardado con solapamiento"),
  ).toBeVisible();

  const client = await createUserClient();
  const { data, error } = await client
    .from("calendar_blocks")
    .select("title, starts_at_local, ends_at_local")
    .in("title", [firstTitle, secondTitle])
    .order("starts_at_local");
  expect(error).toBeNull();
  expect(data).toEqual([
    {
      title: firstTitle,
      starts_at_local: `${date}T11:00:00`,
      ends_at_local: `${date}T12:00:00`,
    },
    {
      title: secondTitle,
      starts_at_local: `${date}T11:30:00`,
      ends_at_local: `${date}T12:30:00`,
    },
  ]);
});

test("rechaza horas no válidas y se adapta a móvil sin scroll horizontal", async ({
  page,
}) => {
  await page.goto("/calendario");
  const date = await getLocalDate(page);
  await page.getByRole("button", { name: "Nuevo bloque", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nombre del evento").fill(`Inválido ${Date.now()}`);
  await dialog
    .getByLabel("Fecha y hora de inicio")
    .fill(`${date}T10:00`);
  await dialog
    .getByLabel("Fecha y hora de fin")
    .fill(`${date}T10:00`);
  await dialog.getByRole("button", { name: "Crear bloque" }).click();
  await expect(
    dialog.getByText("La hora final debe ser posterior a la hora inicial."),
  ).toBeVisible();
  await expect(dialog).toBeVisible();

  await page.setViewportSize({ width: 390, height: 900 });
  const dialogDimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(dialogDimensions.scrollWidth).toBeLessThanOrEqual(
    dialogDimensions.clientWidth,
  );
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toBeHidden();

  for (const width of [1440, 390, 767, 768]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(
      page.getByRole("heading", { name: "Calendario", exact: true }),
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
