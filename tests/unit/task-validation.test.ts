import { describe, expect, it } from "vitest";

import {
  normalizeLabels,
  validateTaskInput,
  type TaskInput,
} from "../../src/features/tasks/validation";

function validInput(overrides: Partial<TaskInput> = {}): TaskInput {
  return {
    title: "Preparar entrega",
    priority: "medium",
    estimatedMinutes: "25",
    dueDate: "",
    startsAtLocal: "",
    labels: [],
    ...overrides,
  };
}

describe("validación de tareas", () => {
  it("rechaza un título vacío", () => {
    expect(validateTaskInput(validInput({ title: "   " })).title).toBe(
      "Escribe un título para la tarea.",
    );
  });

  it("rechaza una estimación vacía", () => {
    expect(
      validateTaskInput(validInput({ estimatedMinutes: "" })).estimatedMinutes,
    ).toBe("Escribe una estimación en minutos.");
  });

  it("rechaza una estimación decimal", () => {
    expect(
      validateTaskInput(validInput({ estimatedMinutes: "1.5" })).estimatedMinutes,
    ).toBe("La estimación debe ser un número entero mayor que 0.");
  });

  it("rechaza cero minutos", () => {
    expect(
      validateTaskInput(validInput({ estimatedMinutes: "0" })).estimatedMinutes,
    ).toBe("La estimación debe ser un número entero mayor que 0.");
  });

  it("rechaza una estimación negativa", () => {
    expect(
      validateTaskInput(validInput({ estimatedMinutes: "-2" })).estimatedMinutes,
    ).toBe("La estimación debe ser un número entero mayor que 0.");
  });

  it("acepta un título con espacios externos y una estimación entera positiva", () => {
    expect(validateTaskInput(validInput({ title: "  Leer  " }))).toEqual({});
  });

  it("acepta la fecha y hora de inicio opcionales vacías o válidas", () => {
    expect(validateTaskInput(validInput({ startsAtLocal: "" })).startsAtLocal).toBeUndefined();
    expect(
      validateTaskInput(validInput({ startsAtLocal: "2026-12-06T09:30" }))
        .startsAtLocal,
    ).toBeUndefined();
  });

  it("rechaza una fecha y hora de inicio local imposible", () => {
    expect(
      validateTaskInput(validInput({ startsAtLocal: "2026-02-30T09:30" }))
        .startsAtLocal,
    ).toBe("Selecciona una fecha y hora de inicio válidas.");
  });

  it("normaliza etiquetas repetidas sin distinguir mayúsculas", () => {
    expect(normalizeLabels([" Trabajo ", "trabajo", "", "Lectura"])).toEqual([
      "Trabajo",
      "Lectura",
    ]);
  });
});
