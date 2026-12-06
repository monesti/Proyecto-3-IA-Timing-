import { loadEnvConfig } from "@next/env";
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const originalNodeEnv = Object.getOwnPropertyDescriptor(
  process.env,
  "NODE_ENV",
);
Object.defineProperty(process.env, "NODE_ENV", {
  configurable: true,
  enumerable: true,
  value: "development",
  writable: true,
});
try {
  loadEnvConfig(process.cwd(), true, undefined, true);
} finally {
  Object.defineProperty(
    process.env,
    "NODE_ENV",
    originalNodeEnv ?? {
      configurable: true,
      enumerable: true,
      value: undefined,
      writable: true,
    },
  );
}

type TestUser = {
  client: SupabaseClient;
  id: string;
};

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Completa ${name} en .env.local para las pruebas remotas.`);
  }
  return value;
}

async function signInTestUser(
  emailVariable: string,
  passwordVariable: string,
): Promise<TestUser> {
  const client = createClient(
    requiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requiredEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    },
  );
  const { data, error } = await client.auth.signInWithPassword({
    email: requiredEnv(emailVariable),
    password: requiredEnv(passwordVariable),
  });

  if (error) {
    throw new Error(`No se pudo autenticar la cuenta de prueba ${emailVariable}.`);
  }
  if (!data.user) {
    throw new Error(`Supabase no devolvió el usuario de prueba ${emailVariable}.`);
  }

  return { client, id: data.user.id };
}

function ensureNoError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message);
  }
}

function requireData<T>(data: T | null, message: string): T {
  if (data === null) {
    throw new Error(message);
  }
  return data;
}

function localDate(value: Date) {
  return [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, "0"),
    String(value.getDate()).padStart(2, "0"),
  ].join("-");
}

function localDateTime(value: Date) {
  return `${localDate(value)} ${[
    value.getHours(),
    value.getMinutes(),
    value.getSeconds(),
  ]
    .map((part) => String(part).padStart(2, "0"))
    .join(":")}`;
}

describe("RLS y concurrencia en Supabase remoto", () => {
  let userA: TestUser | undefined;
  let userB: TestUser | undefined;
  let taskAId = "";
  let taskASecondId = "";
  let taskRpcSecondId = "";
  let taskBId = "";
  let labelAId = "";
  let taskLabelAId = "";
  let blockAId = "";
  let closedSessionAId = "";
  const taskAIds: string[] = [];

  function getUserA() {
    if (!userA) {
      throw new Error("No se inició la cuenta de prueba A.");
    }
    return userA;
  }

  function getUserB() {
    if (!userB) {
      throw new Error("No se inició la cuenta de prueba B.");
    }
    return userB;
  }

  beforeAll(async () => {
    userA = await signInTestUser(
      "SUPABASE_TEST_USER_A_EMAIL",
      "SUPABASE_TEST_USER_A_PASSWORD",
    );
    userB = await signInTestUser(
      "SUPABASE_TEST_USER_B_EMAIL",
      "SUPABASE_TEST_USER_B_PASSWORD",
    );

    if (userA.id === userB.id) {
      throw new Error("Las cuentas de prueba A y B deben ser distintas.");
    }

    const accountA = userA;
    const accountB = userB;
    const { data: activeSessions, error: activeSessionsError } =
      await accountA.client
        .from("timer_sessions")
        .select("id")
        .is("ended_at", null)
        .limit(1);
    ensureNoError(activeSessionsError);

    if (!activeSessions) {
      throw new Error("Supabase no devolvió el estado del temporizador de prueba.");
    }

    if (activeSessions.length > 0) {
      throw new Error(
        "La cuenta A tiene un temporizador activo; usa una cuenta de prueba dedicada sin sesiones activas.",
      );
    }

    const uniqueSuffix = `${Date.now()}-${randomUUID()}`;
    const { data: taskA, error: taskAError } = await accountA.client
      .from("tasks")
      .insert({
        title: `RLS A ${uniqueSuffix}`,
        estimated_minutes: 10,
      })
      .select("id")
      .single();
    ensureNoError(taskAError);
    taskAId = requireData(taskA, "Supabase no devolvió la tarea de A.").id;
    taskAIds.push(taskAId);

    const { data: taskASecond, error: taskASecondError } = await accountA.client
      .from("tasks")
      .insert({
        title: `RPC A ${uniqueSuffix}`,
        estimated_minutes: 10,
      })
      .select("id")
      .single();
    ensureNoError(taskASecondError);
    taskASecondId = requireData(
      taskASecond,
      "Supabase no devolvió la segunda tarea de A.",
    ).id;
    taskAIds.push(taskASecondId);

    const { data: taskRpcSecond, error: taskRpcSecondError } =
      await accountA.client
        .from("tasks")
        .insert({
          title: `RPC B ${uniqueSuffix}`,
          estimated_minutes: 10,
        })
        .select("id")
        .single();
    ensureNoError(taskRpcSecondError);
    taskRpcSecondId = requireData(
      taskRpcSecond,
      "Supabase no devolvió la tercera tarea de A.",
    ).id;
    taskAIds.push(taskRpcSecondId);

    const { data: taskB, error: taskBError } = await accountB.client
      .from("tasks")
      .insert({
        title: `RLS B ${uniqueSuffix}`,
        estimated_minutes: 10,
      })
      .select("id")
      .single();
    ensureNoError(taskBError);
    taskBId = requireData(taskB, "Supabase no devolvió la tarea de B.").id;

    const { data: labelA, error: labelAError } = await accountA.client
      .from("labels")
      .insert({ name: `Etiqueta RLS ${uniqueSuffix}` })
      .select("id")
      .single();
    ensureNoError(labelAError);
    labelAId = requireData(labelA, "Supabase no devolvió la etiqueta de A.").id;

    const { data: taskLabel, error: taskLabelError } = await accountA.client
      .from("task_labels")
      .insert({ task_id: taskAId, label_id: labelAId })
      .select("task_id")
      .single();
    ensureNoError(taskLabelError);
    taskLabelAId = requireData(
      taskLabel,
      "Supabase no devolvió la relación tarea-etiqueta.",
    ).task_id;

    const startsAt = new Date(Date.now() - 60_000);
    const endsAt = new Date();
    const { data: block, error: blockError } = await accountA.client
      .from("calendar_blocks")
      .insert({
        task_id: taskAId,
        type: "task",
        title: `Bloque RLS ${uniqueSuffix}`,
        starts_at_local: localDateTime(startsAt),
        ends_at_local: localDateTime(endsAt),
      })
      .select("id")
      .single();
    ensureNoError(blockError);
    blockAId = requireData(
      block,
      "Supabase no devolvió el bloque de calendario.",
    ).id;

    const { data: closedSession, error: closedSessionError } =
      await accountA.client
        .from("timer_sessions")
        .insert({
          task_id: taskAId,
          started_at: startsAt.toISOString(),
          ended_at: endsAt.toISOString(),
          local_start_date: localDate(endsAt),
        })
        .select("id")
        .single();
    ensureNoError(closedSessionError);
    closedSessionAId = requireData(
      closedSession,
      "Supabase no devolvió la sesión cerrada.",
    ).id;
  }, 30_000);

  afterAll(async () => {
    if (userA) {
      if (taskAIds.length > 0) {
        const { error } = await userA.client
          .from("timer_sessions")
          .delete()
          .in("task_id", taskAIds);
        ensureNoError(error);
      }

      if (blockAId) {
        const { error } = await userA.client
          .from("calendar_blocks")
          .delete()
          .eq("id", blockAId);
        ensureNoError(error);
      }

      if (taskLabelAId && labelAId) {
        const { error } = await userA.client
          .from("task_labels")
          .delete()
          .eq("task_id", taskLabelAId)
          .eq("label_id", labelAId);
        ensureNoError(error);
      }

      if (labelAId) {
        const { error } = await userA.client
          .from("labels")
          .delete()
          .eq("id", labelAId);
        ensureNoError(error);
      }

      if (taskAIds.length > 0) {
        const { error } = await userA.client
          .from("tasks")
          .delete()
          .in("id", taskAIds);
        ensureNoError(error);
      }
    }

    if (userB && taskBId) {
      const { error } = await userB.client
        .from("tasks")
        .delete()
        .eq("id", taskBId);
      ensureNoError(error);
    }
  }, 30_000);

  it("aísla tareas, etiquetas, relaciones, bloques y sesiones por usuario", async () => {
    const accountA = getUserA();
    const accountB = getUserB();
    type ReadResult = {
      data: unknown[] | null;
      error: { message: string } | null;
    };
    const readsAsA: ReadResult[] = await Promise.all([
      accountA.client.from("tasks").select("id").eq("id", taskAId),
      accountA.client.from("labels").select("id").eq("id", labelAId),
      accountA.client
        .from("task_labels")
        .select("task_id")
        .eq("task_id", taskLabelAId),
      accountA.client
        .from("calendar_blocks")
        .select("id")
        .eq("id", blockAId),
      accountA.client
        .from("timer_sessions")
        .select("id")
        .eq("id", closedSessionAId),
    ]);
    const readsAsB: ReadResult[] = await Promise.all([
      accountB.client.from("tasks").select("id").eq("id", taskAId),
      accountB.client.from("labels").select("id").eq("id", labelAId),
      accountB.client
        .from("task_labels")
        .select("task_id")
        .eq("task_id", taskLabelAId),
      accountB.client
        .from("calendar_blocks")
        .select("id")
        .eq("id", blockAId),
      accountB.client
        .from("timer_sessions")
        .select("id")
        .eq("id", closedSessionAId),
    ]);

    readsAsA.forEach(({ data, error }) => {
      ensureNoError(error);
      expect(data).toHaveLength(1);
    });
    readsAsB.forEach(({ data, error }) => {
      ensureNoError(error);
      expect(data).toHaveLength(0);
    });
  });

  it("impide que B actualice la tarea de A", async () => {
    const accountA = getUserA();
    const accountB = getUserB();
    const { data, error } = await accountB.client
      .from("tasks")
      .update({ title: "Cambio no autorizado" })
      .eq("id", taskAId)
      .select("id");
    ensureNoError(error);
    expect(data).toHaveLength(0);

    const { data: task, error: verifyError } = await accountA.client
      .from("tasks")
      .select("title")
      .eq("id", taskAId)
      .single();
    ensureNoError(verifyError);
    expect(
      requireData(task, "Supabase no devolvió la tarea de A para verificarla.")
        .title,
    ).not.toBe("Cambio no autorizado");
  });

  it("rechaza inserciones y relaciones cruzadas entre cuentas", async () => {
    const accountA = getUserA();
    const accountB = getUserB();
    const attempts: Array<{
      data: unknown;
      error: { message: string } | null;
    }> = await Promise.all([
      accountB.client.from("tasks").insert({
        user_id: accountA.id,
        title: "Inserción cruzada",
        estimated_minutes: 10,
      }),
      accountB.client.from("labels").insert({
        user_id: accountA.id,
        name: "Etiqueta cruzada",
      }),
      accountB.client.from("task_labels").insert({
        user_id: accountB.id,
        task_id: taskAId,
        label_id: labelAId,
      }),
      accountB.client.from("calendar_blocks").insert({
        user_id: accountB.id,
        task_id: taskAId,
        type: "task",
        title: "Bloque cruzado",
        starts_at_local: "2026-01-01 09:00:00",
        ends_at_local: "2026-01-01 10:00:00",
      }),
      accountB.client.from("timer_sessions").insert({
        user_id: accountB.id,
        task_id: taskAId,
        started_at: new Date().toISOString(),
        local_start_date: localDate(new Date()),
      }),
    ]);

    attempts.forEach(({ data, error }) => {
      expect(error).not.toBeNull();
      expect(data).toBeNull();
    });
  });

  it("mantiene los datos propios de B disponibles", async () => {
    const { data, error } = await getUserB().client
      .from("tasks")
      .select("id")
      .eq("id", taskBId)
      .single();
    ensureNoError(error);
    expect(
      requireData(data, "Supabase no devolvió la tarea propia de B.").id,
    ).toBe(taskBId);
  });

  it("serializa dos inicios concurrentes y deja solo una sesión activa", async () => {
    const accountA = getUserA();
    const startDate = localDate(new Date());
    const results: Array<{ error: { message: string } | null }> =
      await Promise.all([
      accountA.client.rpc("start_timer_session", {
        p_task_id: taskASecondId,
        p_local_start_date: startDate,
      }),
      accountA.client.rpc("start_timer_session", {
        p_task_id: taskRpcSecondId,
        p_local_start_date: startDate,
      }),
      ]);
    results.forEach(({ error }) => ensureNoError(error));

    const { data, error } = await accountA.client
      .from("timer_sessions")
      .select("id, ended_at")
      .in("task_id", [taskASecondId, taskRpcSecondId]);
    ensureNoError(error);
    const sessions: Array<{ id: string; ended_at: string | null }> =
      requireData(data, "Supabase no devolvió las sesiones creadas por la RPC.");

    expect(sessions).toHaveLength(2);
    expect(sessions.filter((session) => session.ended_at === null)).toHaveLength(
      1,
    );
  });
});
