import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });

function getTestCredentials(
  prefix: "SUPABASE_TEST_USER_A" | "SUPABASE_TEST_SIGNUP",
) {
  const email = process.env[`${prefix}_EMAIL`];
  const password = process.env[`${prefix}_PASSWORD`];

  if (!email || !password) {
    throw new Error(
      `Completa ${prefix}_EMAIL y ${prefix}_PASSWORD en .env.local para estas pruebas.`,
    );
  }

  return { email, password };
}

async function signIn(page: Page) {
  const credentials = getTestCredentials("SUPABASE_TEST_USER_A");

  await page.goto("/acceso");
  await page.getByLabel("Correo electrónico").fill(credentials.email);
  await page.getByLabel("Contraseña").fill(credentials.password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(
    page.getByRole("heading", { name: "Hoy", exact: true }),
  ).toBeVisible();
}

test("una sesión válida abre una ruta privada", async ({ page }) => {
  await signIn(page);
});

test("la sesión sigue activa después de recargar", async ({ page }) => {
  await signIn(page);
  await page.reload();

  await expect(
    page.getByRole("heading", { name: "Hoy", exact: true }),
  ).toBeVisible();
});

test("cerrar sesión protege de nuevo la ruta privada", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "Cerrar sesión" }).click();

  await expect(page).toHaveURL(/\/acceso$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/acceso$/);
});

test("credenciales incorrectas muestran un mensaje claro", async ({ page }) => {
  const credentials = getTestCredentials("SUPABASE_TEST_USER_A");

  await page.goto("/acceso");
  await page.getByLabel("Correo electrónico").fill(credentials.email);
  await page.getByLabel("Contraseña").fill(`${credentials.password} incorrecta`);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();

  await expect(
    page.getByRole("alert").getByText("El correo o la contraseña no coinciden."),
  ).toBeVisible();
});

test("el registro válido crea una sesión o informa la confirmación por correo", async ({
  page,
}) => {
  const credentials = getTestCredentials("SUPABASE_TEST_SIGNUP");
  const atIndex = credentials.email.lastIndexOf("@");
  if (atIndex <= 0 || atIndex === credentials.email.length - 1) {
    throw new Error("SUPABASE_TEST_SIGNUP_EMAIL debe ser un correo válido.");
  }
  const signupEmail = `${credentials.email.slice(0, atIndex)}-${Date.now()}${credentials.email.slice(atIndex)}`;

  await page.goto("/acceso");
  await page.getByRole("tab", { name: "Crear cuenta" }).click();
  const signupPanel = page.getByRole("tabpanel", { name: "Crear cuenta" });
  await signupPanel.getByLabel("Correo electrónico").fill(signupEmail);
  await signupPanel.getByLabel("Contraseña").fill(credentials.password);
  await signupPanel.getByRole("button", { name: "Crear cuenta" }).click();

  const hasSession = page.getByRole("heading", {
    name: "Hoy",
    exact: true,
  });
  const confirmationNotice = page
    .getByRole("status")
    .filter({
      hasText:
        "Si el correo puede registrarse, recibirás un mensaje para confirmar tu cuenta.",
    });
  await expect(hasSession.or(confirmationNotice)).toBeVisible();
});
