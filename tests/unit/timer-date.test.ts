import { describe, expect, it } from "vitest";

import {
  formatElapsedTime,
  getElapsedSeconds,
  sumClosedSessionSeconds,
} from "../../src/features/timer/elapsed-time";
import {
  comparePendingTasks,
  formatLocalDate,
  getLocalDateString,
  isLocalDate,
  nextLocalDate,
} from "../../src/features/timer/timer-state";

describe("fechas locales del temporizador", () => {
  it("usa los componentes de fecha local, no la fecha UTC", () => {
    const localDate = new Date(2026, 11, 6, 23, 30);

    expect(getLocalDateString(localDate)).toBe("2026-12-06");
  });

  it("rechaza fechas inexistentes y acepta fechas ISO válidas", () => {
    expect(isLocalDate("2024-02-29")).toBe(true);
    expect(isLocalDate("2025-02-29")).toBe(false);
    expect(isLocalDate("2026-2-06")).toBe(false);
  });

  it("avanza al día siguiente incluyendo los cambios de mes y año", () => {
    expect(nextLocalDate("2024-02-28")).toBe("2024-02-29");
    expect(nextLocalDate("2026-12-31")).toBe("2027-01-01");
  });

  it("formatea la fecha en español sin desplazar el día", () => {
    expect(formatLocalDate("2026-12-06")).toBe(
      "domingo, 6 de diciembre de 2026",
    );
  });

  it("ordena pendientes por prioridad y vencimiento, dejando sin fecha al final", () => {
    const tasks = [
      { title: "Sin fecha", priority: "high" as const, dueDate: null },
      { title: "Prioridad media", priority: "medium" as const, dueDate: "2026-01-01" },
      { title: "Vence después", priority: "high" as const, dueDate: "2026-01-02" },
      { title: "Vence antes", priority: "high" as const, dueDate: "2026-01-01" },
    ];

    expect([...tasks].sort(comparePendingTasks).map((task) => task.title)).toEqual([
      "Vence antes",
      "Vence después",
      "Sin fecha",
      "Prioridad media",
    ]);
  });

  it("calcula el tiempo desde las marcas del servidor y no muestra tiempo negativo", () => {
    expect(
      getElapsedSeconds(
        "2026-12-06T14:00:00.000Z",
        "2026-12-06T15:15:09.000Z",
      ),
    ).toBe(4509);
    expect(
      getElapsedSeconds(
        "2026-12-06T15:00:00.000Z",
        "2026-12-06T14:59:59.000Z",
      ),
    ).toBe(0);
  });

  it("muestra horas, minutos y segundos con cifras tabulares", () => {
    expect(formatElapsedTime(0)).toBe("00:00:00");
    expect(formatElapsedTime(3661)).toBe("01:01:01");
  });

  it("suma todas las sesiones cerradas e ignora la sesión activa", () => {
    expect(
      sumClosedSessionSeconds([
        {
          startedAt: "2026-12-06T14:00:00.000Z",
          endedAt: "2026-12-06T14:02:10.000Z",
        },
        {
          startedAt: "2026-12-06T14:30:00.000Z",
          endedAt: "2026-12-06T14:31:15.000Z",
        },
        {
          startedAt: "2026-12-06T15:00:00.000Z",
          endedAt: null,
        },
      ]),
    ).toBe(205);
  });

  it("devuelve cero cuando no hay sesiones cerradas", () => {
    expect(sumClosedSessionSeconds([])).toBe(0);
    expect(
      sumClosedSessionSeconds([
        {
          startedAt: "2026-12-06T15:00:00.000Z",
          endedAt: null,
        },
      ]),
    ).toBe(0);
  });
});
