import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/acceso");
});

test("redirige a visitantes sin sesión desde una ruta privada", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page).toHaveURL(/\/acceso$/);
  await expect(
    page.getByRole("heading", { name: "Tu tiempo, en orden" }),
  ).toBeVisible();
});

test("muestra el formulario de acceso en escritorio sin desbordamiento", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  await expect(page.getByRole("heading", { name: "Tu tiempo, en orden" }))
    .toBeVisible();
  await expect(page.getByRole("tab", { name: "Iniciar sesión" })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("muestra el formulario en una columna y sin desplazamiento en celular", async ({
  page,
}) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });

    await expect(page.getByRole("textbox", { name: "Correo electrónico" }))
      .toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
});

test("mantiene el formulario usable en ambos lados del umbral de 768 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 767, height: 900 });
  await expect(page.getByRole("button", { name: "Iniciar sesión" })).toBeVisible();

  await page.setViewportSize({ width: 768, height: 900 });
  await expect(page.getByRole("button", { name: "Iniciar sesión" })).toBeVisible();
});

test("mantiene el foco de teclado visible en la marca", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.keyboard.press("Tab");

  const brandLink = page.getByRole("link", { name: "Timing" });
  await expect(brandLink).toBeFocused();
  await expect(brandLink).toHaveCSS("outline-style", "solid");
});

test("usa español y aplica los colores aprobados de Timing", async ({
  page,
}) => {
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(
    page.getByRole("heading", { name: "Tu tiempo, en orden" }),
  ).toBeVisible();
  await expect(page.getByRole("tab", { name: "Crear cuenta" })).toBeVisible();
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(235, 251, 244)",
  );
  await expect(page.locator("h1")).toHaveCSS("color", "rgb(21, 63, 73)");
});

test("carga el cascarón sin errores de consola ni de página", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Tu tiempo, en orden" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
