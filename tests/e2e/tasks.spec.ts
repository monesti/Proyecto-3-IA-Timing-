import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

test.describe.configure({ mode: "serial" });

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
    estimate?: string;
    dueDate?: string;
    label?: string;
    startsAtLocal?: string;
  },
) {
  await page.getByRole("button", { name: "Nueva tarea", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Título").fill(task.title);
  await dialog
    .getByLabel("Estimación (minutos)")
    .fill(task.estimate ?? "25");

  if (task.priority && task.priority !== "Media") {
    await dialog.getByRole("combobox", { name: "Prioridad" }).click();
    await page.getByRole("option", { name: task.priority, exact: true }).click();
  }

  if (task.dueDate) {
    await dialog.getByLabel("Fecha límite (opcional)").fill(task.dueDate);
  }

  if (task.startsAtLocal) {
    await dialog
      .getByLabel("Fecha y hora de inicio (opcional)")
      .fill(task.startsAtLocal);
  }

  if (task.label) {
    const labelInput = dialog.getByRole("textbox", { name: "Etiquetas" });
    await labelInput.fill(task.label);
    await labelInput.press("Enter");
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
    throw new Error("No se pudo iniciar la cuenta de prueba de tareas.");
  }

  return client;
}

async function selectTaskId(title: string) {
  const client = await createUserClient();
  const { data, error } = await client
    .from("tasks")
    .select("id")
    .eq("title", title)
    .maybeSingle();

  if (error || !data) {
    throw new Error("No se encontró la tarea de prueba en Supabase.");
  }

  return { client, taskId: data.id };
}

async function cleanupTestData(taskTitles: string[], labelNames: string[] = []) {
  const client = await createUserClient();
  const { data: tasks, error: taskQueryError } = await client
    .from("tasks")
    .select("id")
    .in("title", taskTitles);

  if (taskQueryError) {
    throw new Error("No se pudieron consultar las tareas de prueba para limpiarlas.");
  }

  const taskIds = (tasks ?? []).map((task) => task.id);
  if (taskIds.length > 0) {
    const { error: sessionError } = await client
      .from("timer_sessions")
      .delete()
      .in("task_id", taskIds);
    if (sessionError) {
      throw new Error("No se pudo limpiar el historial de tareas de prueba.");
    }

    const { error: taskError } = await client
      .from("tasks")
      .delete()
      .in("id", taskIds);
    if (taskError) {
      throw new Error("No se pudieron limpiar las tareas de prueba.");
    }
  }

  if (labelNames.length > 0) {
    const { error: labelError } = await client
      .from("labels")
      .delete()
      .in("name", labelNames);
    if (labelError) {
      throw new Error("No se pudieron limpiar las etiquetas de prueba.");
    }
  }
}

test.beforeEach(async ({ page }) => {
  await signIn(page);
});

test("crea, edita y completa una tarea que persiste al recargar", async ({
  page,
}) => {
  const suffix = Date.now();
  const originalTitle = `Tarea de prueba ${suffix}`;
  const updatedTitle = `Tarea actualizada ${suffix}`;

  await page.goto("/tareas");
  try {
    await createTask(page, {
      title: originalTitle,
      priority: "Alta",
      estimate: "25",
      dueDate: "2099-02-14",
      label: `proyecto-${suffix}`,
    });

    await expect(page.getByText(originalTitle, { exact: true })).toBeVisible();
    await page.reload();
    let taskRow = page.getByRole("listitem").filter({ hasText: originalTitle });
    await expect(taskRow).toBeVisible();
    await expect(taskRow.getByText("Alta", { exact: true })).toBeVisible();
    await expect(
      taskRow.getByText(`proyecto-${suffix}`, { exact: true }),
    ).toBeVisible();

    await taskRow.getByRole("button", { name: `Editar ${originalTitle}` }).click();
    const editDialog = page.getByRole("dialog");
    await editDialog.getByLabel("Título").fill(updatedTitle);
    await editDialog.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(editDialog).toBeHidden();

    taskRow = page.getByRole("listitem").filter({ hasText: updatedTitle });
    await taskRow
      .getByRole("button", { name: `Marcar ${updatedTitle} como completada` })
      .click();
    await expect(
      page.getByRole("list", { name: "Tareas completadas" }).getByText(updatedTitle),
    ).toBeVisible();

    await page.reload();
    await expect(
      page.getByRole("list", { name: "Tareas completadas" }).getByText(updatedTitle),
    ).toBeVisible();
  } finally {
    await cleanupTestData([originalTitle, updatedTitle], [`proyecto-${suffix}`]);
  }
});

test("una tarea sin inicio opcional no crea un bloque de calendario", async ({
  page,
}) => {
  const title = `Sin horario ${Date.now()}`;

  await page.goto("/tareas");
  try {
    await createTask(page, { title });
    const { client, taskId } = await selectTaskId(title);
    const { data: blocks, error } = await client
      .from("calendar_blocks")
      .select("id")
      .eq("task_id", taskId);

    expect(error).toBeNull();
    expect(blocks).toEqual([]);
  } finally {
    await cleanupTestData([title]);
  }
});

test("crea un bloque vinculado y calcula el fin cruzando año", async ({
  page,
}) => {
  const title = `Con horario ${Date.now()}`;

  await page.goto("/tareas");
  try {
    await createTask(page, {
      title,
      estimate: "40",
      startsAtLocal: "2099-12-31T23:40",
    });
    await expect(
      page.getByRole("status").filter({
        hasText: "Tarea creada y añadida al calendario.",
      }),
    ).toBeVisible();

    const { client, taskId } = await selectTaskId(title);
    const { data: blocks, error } = await client
      .from("calendar_blocks")
      .select("task_id, starts_at_local, ends_at_local")
      .eq("task_id", taskId);

    expect(error).toBeNull();
    expect(blocks).toHaveLength(1);
    expect(blocks?.[0].task_id).toBe(taskId);
    expect(blocks?.[0].starts_at_local.replace(" ", "T").slice(0, 16)).toBe(
      "2099-12-31T23:40",
    );
    expect(blocks?.[0].ends_at_local.replace(" ", "T").slice(0, 16)).toBe(
      "2100-01-01T00:20",
    );
  } finally {
    await cleanupTestData([title]);
  }
});

test("el horario automático permite y avisa solapamientos", async ({ page }) => {
  const suffix = Date.now();
  const existingTitle = `Bloque existente ${suffix}`;
  const scheduledTitle = `Bloque solapado ${suffix}`;

  await page.goto("/tareas");
  try {
    await createTask(page, { title: existingTitle });
    const { client, taskId: existingTaskId } =
      await selectTaskId(existingTitle);
    const { error: blockError } = await client.from("calendar_blocks").insert({
      task_id: existingTaskId,
      type: "task",
      title: existingTitle,
      starts_at_local: "2099-01-01T10:10:00",
      ends_at_local: "2099-01-01T10:20:00",
    });
    if (blockError) {
      throw new Error("No se pudo preparar el bloque para la prueba.");
    }

    await createTask(page, {
      title: scheduledTitle,
      startsAtLocal: "2099-01-01T10:00",
    });
    await expect(
      page.getByRole("status").filter({ hasText: "se solapa con otro bloque" }),
    ).toBeVisible();

    const { taskId } = await selectTaskId(scheduledTitle);
    const { data: blocks, error } = await client
      .from("calendar_blocks")
      .select("task_id")
      .eq("task_id", taskId);
    expect(error).toBeNull();
    expect(blocks).toHaveLength(1);
  } finally {
    await cleanupTestData([existingTitle, scheduledTitle]);
  }
});

test("muestra errores en español y no guarda título ni estimación inválidos", async ({
  page,
}) => {
  await page.goto("/tareas");
  await page.getByRole("button", { name: "Nueva tarea", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Crear tarea" }).click();

  await expect(
    dialog.getByText("Escribe un título para la tarea.", { exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByText("Escribe una estimación en minutos.", { exact: true }),
  ).toBeVisible();

  await dialog.getByLabel("Título").fill(`Inválida ${Date.now()}`);
  const estimate = dialog.getByLabel("Estimación (minutos)");
  for (const invalidValue of ["1.5", "0", "-2"]) {
    await estimate.fill(invalidValue);
    await dialog.getByRole("button", { name: "Crear tarea" }).click();
    await expect(
      dialog.getByText(
        "La estimación debe ser un número entero mayor que 0.",
        { exact: true },
      ),
    ).toBeVisible();
  }
});

test("combina filtros y ordena por prioridad y fecha límite", async ({
  page,
}) => {
  const suffix = Date.now();
  const tag = `orden-${suffix}`;
  const earliest = `Orden A ${suffix}`;
  const later = `Orden B ${suffix}`;
  const noDueDate = `Orden C ${suffix}`;
  const mediumPriority = `Orden D ${suffix}`;
  const lowPriority = `Orden E ${suffix}`;

  await page.goto("/tareas");
  try {
    await createTask(page, {
      title: earliest,
      priority: "Alta",
      dueDate: "2099-01-01",
      label: tag,
    });
    await createTask(page, {
      title: later,
      priority: "Alta",
      dueDate: "2099-01-02",
      label: tag,
    });
    await createTask(page, {
      title: noDueDate,
      priority: "Alta",
      label: tag,
    });
    await createTask(page, {
      title: mediumPriority,
      priority: "Media",
      dueDate: "2099-01-01",
      label: tag,
    });
    await createTask(page, {
      title: lowPriority,
      priority: "Baja",
      dueDate: "2099-01-01",
      label: tag,
    });

    const priorityFilter = page.getByRole("combobox", { name: "Prioridad" });
    await priorityFilter.click();
    await page.getByRole("option", { name: "Alta", exact: true }).click();
    const dateFilter = page.getByLabel("Fecha límite");
    await dateFilter.fill("2099-01-01");
    const labelFilter = page.getByRole("combobox", { name: "Etiqueta" });
    await labelFilter.click();
    await page.getByRole("option", { name: tag, exact: true }).click();

    const pendingList = page.getByRole("list", { name: "Tareas pendientes" });
    await expect(pendingList.getByText(earliest, { exact: true })).toBeVisible();
    await expect(pendingList.getByText(later, { exact: true })).toHaveCount(0);
    await expect(pendingList.getByText(noDueDate, { exact: true })).toHaveCount(0);
    await expect(pendingList.getByText(mediumPriority, { exact: true })).toHaveCount(0);

    await dateFilter.fill("");
    const orderedTitles = await pendingList.locator("li").allTextContents();
    const firstIndex = orderedTitles.findIndex((text) => text.includes(earliest));
    const laterIndex = orderedTitles.findIndex((text) => text.includes(later));
    const noDateIndex = orderedTitles.findIndex((text) => text.includes(noDueDate));
    expect(firstIndex).toBeGreaterThanOrEqual(0);
    expect(laterIndex).toBeGreaterThan(firstIndex);
    expect(noDateIndex).toBeGreaterThan(laterIndex);

    await priorityFilter.click();
    await page.getByRole("option", { name: "Todas", exact: true }).click();
    await expect(
      pendingList.getByText(lowPriority, { exact: true }),
    ).toBeVisible();
    const allOrderedTitles = await pendingList.locator("li").allTextContents();
    const mediumIndex = allOrderedTitles.findIndex((text) =>
      text.includes(mediumPriority),
    );
    const lowIndex = allOrderedTitles.findIndex((text) =>
      text.includes(lowPriority),
    );
    const allNoDateIndex = allOrderedTitles.findIndex((text) =>
      text.includes(noDueDate),
    );
    expect(mediumIndex).toBeGreaterThan(allNoDateIndex);
    expect(lowIndex).toBeGreaterThan(mediumIndex);
  } finally {
    await cleanupTestData(
      [earliest, later, noDueDate, mediumPriority, lowPriority],
      [tag],
    );
  }
});

test("elimina tareas sin sesiones y archiva las que conservan historial", async ({
  page,
}) => {
  const suffix = Date.now();
  const deletableTitle = `Eliminar ${suffix}`;
  const archivedTitle = `Archivar ${suffix}`;

  await page.goto("/tareas");
  await createTask(page, { title: deletableTitle });
  const deletableRow = page.getByRole("listitem").filter({ hasText: deletableTitle });
  await deletableRow
    .getByRole("button", { name: `Eliminar ${deletableTitle}` })
    .click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Eliminar tarea" }).click();
  await expect(deletableRow).toHaveCount(0);

  await createTask(page, { title: archivedTitle });
  const { client, taskId } = await selectTaskId(archivedTitle);
  const startedAt = new Date(Date.now() - 60_000);
  const endedAt = new Date();
  const { error: sessionError } = await client.from("timer_sessions").insert({
    task_id: taskId,
    started_at: startedAt.toISOString(),
    ended_at: endedAt.toISOString(),
    local_start_date: endedAt.toISOString().slice(0, 10),
  });
  if (sessionError) {
    throw new Error("No se pudo preparar el historial de la tarea de prueba.");
  }

  try {
    await page.reload();
    const archivedRow = page.getByRole("listitem").filter({ hasText: archivedTitle });
    await archivedRow
      .getByRole("button", { name: `Archivar ${archivedTitle}` })
      .click();
    const confirmation = page.getByRole("alertdialog");
    await expect(
      confirmation.getByText(/conservará sus sesiones registradas/),
    ).toBeVisible();
    await confirmation
      .getByRole("button", { name: "Archivar tarea" })
      .click();
    await expect(archivedRow).toHaveCount(0);
    await expect(
      page.getByRole("status").getByText("Tarea archivada; su historial se conservó."),
    ).toBeVisible();

    const { data: task, error: taskError } = await client
      .from("tasks")
      .select("archived_at")
      .eq("id", taskId)
      .single();
    const { data: sessions, error: sessionsError } = await client
      .from("timer_sessions")
      .select("id")
      .eq("task_id", taskId);
    expect(taskError).toBeNull();
    expect(sessionsError).toBeNull();
    expect(task?.archived_at).toBeTruthy();
    expect(sessions).toHaveLength(1);
  } finally {
    await client.from("timer_sessions").delete().eq("task_id", taskId);
    await client.from("tasks").delete().eq("id", taskId);
  }
});

test("crea desde Hoy en escritorio y móvil sin desbordamiento horizontal", async ({
  page,
}) => {
  const title = `Desde Hoy ${Date.now()}`;

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const desktopCta = page.getByRole("button", {
    name: "Nueva tarea",
    exact: true,
  });
  await expect(desktopCta).toBeVisible();

  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    const mobileCta = page.getByRole("button", {
      name: "Nueva tarea",
      exact: true,
    });
    await expect(mobileCta).toBeVisible();
    const ctaBox = await mobileCta.boundingBox();
    const navigationBox = await page
      .getByRole("navigation", { name: "Navegación inferior" })
      .boundingBox();
    expect(ctaBox).not.toBeNull();
    expect(navigationBox).not.toBeNull();
    expect(ctaBox!.y + ctaBox!.height).toBeLessThan(navigationBox!.y);
    await mobileCta.click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Título").fill(title);
    await dialog.getByLabel("Estimación (minutos)").fill("20");
    await dialog.getByRole("button", { name: "Crear tarea" }).click();
    await expect(dialog).toBeHidden();

    const dimensions = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);

    await page.goto("/tareas");
    await expect(page.getByText(title, { exact: true })).toBeVisible();
    const taskPageDimensions = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(taskPageDimensions.scrollWidth).toBeLessThanOrEqual(
      taskPageDimensions.clientWidth,
    );
  } finally {
    await cleanupTestData([title]);
  }
});

test("muestra Tareas en español y no genera errores de navegador", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  for (const width of [1440, 390, 767, 768]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/tareas");
    await expect(page.getByRole("heading", { name: "Tareas", exact: true })).toBeVisible();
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

  expect(errors).toEqual([]);
});
