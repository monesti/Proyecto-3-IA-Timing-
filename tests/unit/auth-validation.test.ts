import { describe, expect, it } from "vitest";

import { validateAuthForm } from "../../src/features/auth/validation";

describe("validación del formulario de acceso", () => {
  it("indica los campos vacíos", () => {
    expect(validateAuthForm("login", "", "")).toEqual({
      email: "Escribe tu correo electrónico.",
      password: "Escribe tu contraseña.",
    });
  });

  it("rechaza un correo con formato inválido", () => {
    expect(validateAuthForm("login", "correo-inválido", "secreto")).toEqual({
      email: "Escribe un correo electrónico válido.",
    });
  });

  it("exige contraseña al iniciar sesión", () => {
    expect(validateAuthForm("login", "ana@example.com", "")).toEqual({
      password: "Escribe tu contraseña.",
    });
  });

  it("exige seis caracteres como mínimo al crear una cuenta", () => {
    expect(validateAuthForm("signup", "ana@example.com", "12345")).toEqual({
      password: "La contraseña debe tener al menos 6 caracteres.",
    });
  });

  it("acepta credenciales válidas y elimina espacios del correo", () => {
    expect(validateAuthForm("signup", " ana@example.com ", "123456")).toEqual(
      {},
    );
  });
});
