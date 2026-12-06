"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { createClient } from "@/lib/supabase/client";
import {
  validateAuthForm,
  type AuthFieldErrors,
  type AuthMode,
} from "@/features/auth/validation";

export function AuthForm() {
  const searchParams = useSearchParams();
  const callbackError = searchParams.get("error") === "callback";

  return (
    <div className="flex flex-col gap-5">
      {callbackError && (
        <FieldError>
          No se pudo confirmar el correo. Solicita un nuevo enlace e inténtalo
          otra vez.
        </FieldError>
      )}
      <Tabs defaultValue="login">
        <TabsList className="grid h-11 w-full grid-cols-2">
          <TabsTrigger value="login">Iniciar sesión</TabsTrigger>
          <TabsTrigger value="signup">Crear cuenta</TabsTrigger>
        </TabsList>
        <TabsContent value="login" className="mt-6">
          <CredentialsForm mode="login" />
        </TabsContent>
        <TabsContent value="signup" className="mt-6">
          <CredentialsForm mode="signup" />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function CredentialsForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const isSignup = mode === "signup";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setNotice(null);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const errors = validateAuthForm(mode, email, password);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsPending(true);

    try {
      const supabase = createClient();

      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: new URL(
              "/auth/callback",
              window.location.origin,
            ).toString(),
          },
        });

        if (error) {
          setMessage(
            "No se pudo crear la cuenta. Revisa los datos e inténtalo de nuevo.",
          );
          return;
        }

        if (!data.session) {
          setNotice(
            "Si el correo puede registrarse, recibirás un mensaje para confirmar tu cuenta.",
          );
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          setMessage(
            error.status === 400
              ? "El correo o la contraseña no coinciden."
              : "No se pudo iniciar sesión. Inténtalo de nuevo.",
          );
          return;
        }
      }

      router.replace("/");
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error &&
          error.message.startsWith("Falta NEXT_PUBLIC_SUPABASE_")
          ? "Falta configurar Supabase en .env.local."
          : "No se pudo conectar con el servicio de acceso. Revisa tu conexión e inténtalo de nuevo.",
      );
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <FieldGroup>
        <Field data-invalid={Boolean(fieldErrors.email)}>
          <FieldLabel htmlFor={`${mode}-email`}>Correo electrónico</FieldLabel>
          <Input
            id={`${mode}-email`}
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            required
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? `${mode}-email-error` : undefined
            }
            className="h-11"
          />
          {fieldErrors.email && (
            <FieldError id={`${mode}-email-error`}>
              {fieldErrors.email}
            </FieldError>
          )}
        </Field>

        <Field data-invalid={Boolean(fieldErrors.password)}>
          <FieldLabel htmlFor={`${mode}-password`}>Contraseña</FieldLabel>
          <Input
            id={`${mode}-password`}
            name="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
            aria-invalid={Boolean(fieldErrors.password)}
            className="h-11"
            aria-describedby={
              fieldErrors.password ? `${mode}-password-error` : undefined
            }
          />
          {fieldErrors.password ? (
            <FieldError id={`${mode}-password-error`}>
              {fieldErrors.password}
            </FieldError>
          ) : isSignup ? (
            <FieldDescription>
              Usa al menos 6 caracteres.
            </FieldDescription>
          ) : null}
        </Field>

        {message && <FieldError>{message}</FieldError>}
        {notice && (
          <p role="status" className="text-sm leading-6 text-primary">
            {notice}
          </p>
        )}

        <Button type="submit" disabled={isPending} className="w-full">
          {isPending
            ? isSignup
              ? "Creando cuenta…"
              : "Iniciando sesión…"
            : isSignup
              ? "Crear cuenta"
              : "Iniciar sesión"}
        </Button>
      </FieldGroup>
    </form>
  );
}
