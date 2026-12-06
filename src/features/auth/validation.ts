export type AuthMode = "login" | "signup";

export type AuthFieldErrors = {
  email?: string;
  password?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateAuthForm(
  mode: AuthMode,
  email: string,
  password: string,
): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  const normalizedEmail = email.trim();

  if (!normalizedEmail) {
    errors.email = "Escribe tu correo electrónico.";
  } else if (!EMAIL_PATTERN.test(normalizedEmail)) {
    errors.email = "Escribe un correo electrónico válido.";
  }

  if (!password) {
    errors.password = "Escribe tu contraseña.";
  } else if (mode === "signup" && password.length < 6) {
    errors.password = "La contraseña debe tener al menos 6 caracteres.";
  }

  return errors;
}
