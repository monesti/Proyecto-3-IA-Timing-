import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("muestra la navegación lateral en escritorio sin desbordamiento", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  await expect(
    page.getByRole("navigation", { name: "Navegación principal" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Navegación inferior" }),
  ).toBeHidden();
  await expect(page.getByRole("heading", { name: "Hoy" })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("muestra una sola columna y navegación inferior en celular", async ({
  page,
}) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });

    await expect(
      page.getByRole("navigation", { name: "Navegación inferior" }),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Navegación principal" }),
    ).toBeHidden();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
});

test("cambia al layout móvil bajo 768 px y al de escritorio desde 768 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 767, height: 900 });
  await expect(
    page.getByRole("navigation", { name: "Navegación inferior" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Navegación principal" }),
  ).toBeHidden();

  await page.setViewportSize({ width: 768, height: 900 });
  await expect(
    page.getByRole("navigation", { name: "Navegación principal" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Navegación inferior" }),
  ).toBeHidden();
});

test("mantiene el foco de teclado visible en el enlace de marca", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.keyboard.press("Tab");

  const brandLink = page.getByRole("link", { name: "Timing, ir a Hoy" });
  await expect(brandLink).toBeFocused();
  await expect(brandLink).toHaveCSS("outline-style", "solid");
});

test("usa español y aplica los colores aprobados de Timing", async ({
  page,
}) => {
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(
    page.getByRole("heading", { name: "Tu agenda" }),
  ).toBeVisible();
  await expect(page.getByText("Tu día empieza aquí")).toBeVisible();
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
  await expect(page.getByRole("heading", { name: "Hoy" })).toBeVisible();
  expect(errors).toEqual([]);
});
