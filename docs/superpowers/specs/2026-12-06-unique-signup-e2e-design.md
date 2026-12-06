# Diseño: correo único para la prueba E2E de registro

## Intención

Evitar que la prueba de registro falle en ejecuciones posteriores porque la dirección de `SUPABASE_TEST_SIGNUP_EMAIL` ya fue registrada. Cada ejecución debe seguir validando un registro nuevo real en Supabase.

## Alcance y restricciones

- Modificar únicamente la prueba de registro en `tests/e2e/auth.spec.ts`.
- Derivar la dirección desde `SUPABASE_TEST_SIGNUP_EMAIL`, añadiendo un sufijo basado en `Date.now()` antes de `@`.
- No leer, imprimir ni modificar `.env.local`; conservar la contraseña configurada.
- No añadir credenciales administrativas, limpieza de usuarios ni cambios de producto.
- Las cuentas de prueba creadas permanecen en Supabase; se acepta una cuenta por ejecución.

## Enfoques considerados

1. **Sufijo temporal en la parte local (elegido):** prueba cada vez un alta nueva, sin permisos adicionales ni manipulación de datos existentes.
2. **Reutilizar siempre la dirección configurada:** simple, pero las ejecuciones posteriores chocan con una cuenta ya registrada y dejan de probar el caso de alta.
3. **Eliminar la cuenta antes de registrarla:** requiere privilegios administrativos y añade una operación destructiva y credenciales sensibles al flujo de pruebas.

Se elige el primer enfoque por cumplir el objetivo con permisos mínimos y un cambio acotado.

## Verificación y entrega

Ejecutar la suite E2E de Acceso y la integralidad disponible, registrar resultados y fallas en `docs/PRUEBAS.md`, y solo entonces continuar el flujo `feat/timing-mvp` → `develop`. No modificar `main`; confirmar con el usuario antes de cualquier `git push`.
