import { describe, expect, it } from "vitest";

import {
  addLocalMinutes,
  findCalendarOverlaps,
  formatCalendarDay,
  formatWeekRange,
  getWeekDates,
  getWeekStart,
  isLocalDateTime,
  shiftWeek,
  validateCalendarBlockInput,
} from "../../src/features/calendar/calendar-validation";
import type { CalendarBlock, CalendarBlockInput } from "../../src/features/calendar/types";

const validEvent: CalendarBlockInput = {
  type: "event",
  taskId: null,
  title: "Reunión",
  startsAtLocal: "2026-12-07T10:00",
  endsAtLocal: "2026-12-07T11:00",
};

describe("validación del calendario", () => {
  it("valida horas locales ISO y rechaza fechas inexistentes", () => {
    expect(isLocalDateTime("2024-02-29T09:30")).toBe(true);
    expect(isLocalDateTime("2025-02-29T09:30")).toBe(false);
    expect(isLocalDateTime("2026-12-07T24:00")).toBe(false);
    expect(isLocalDateTime("2026-12-07 09:30")).toBe(false);
  });

  it("suma minutos a una fecha y hora local sin alterar el día", () => {
    expect(addLocalMinutes("2026-12-06T09:30", 25)).toBe("2026-12-06T09:55");
  });

  it("suma minutos locales cruzando medianoche, mes y año", () => {
    expect(addLocalMinutes("2026-12-31T23:50", 20)).toBe("2027-01-01T00:10");
  });

  it("rechaza una hora local inválida o una duración no positiva", () => {
    expect(() => addLocalMinutes("2026-02-30T09:30", 15)).toThrow(RangeError);
    expect(() => addLocalMinutes("2026-12-06T09:30", 0)).toThrow(RangeError);
  });

  it("rechaza un evento sin nombre o con una tarea asociada", () => {
    expect(
      validateCalendarBlockInput({
        ...validEvent,
        title: "   ",
        taskId: "task-id",
      }),
    ).toMatchObject({
      title: "Escribe un nombre para el evento.",
      taskId: "Los eventos independientes no deben tener una tarea asociada.",
    });
  });

  it("requiere una tarea asociada para cada bloque de tarea", () => {
    expect(
      validateCalendarBlockInput({
        ...validEvent,
        type: "task",
        taskId: null,
      }).taskId,
    ).toBe("Selecciona la tarea que ocupará este horario.");
  });

  it("rechaza el mismo inicio y un fin anterior", () => {
    for (const endsAtLocal of [
      validEvent.startsAtLocal,
      "2026-12-07T09:59",
    ]) {
      expect(
        validateCalendarBlockInput({ ...validEvent, endsAtLocal }).endsAtLocal,
      ).toBe("La hora final debe ser posterior a la hora inicial.");
    }
  });

  it("calcula semanas de lunes a domingo y navega entre años", () => {
    expect(getWeekStart("2026-12-06")).toBe("2026-11-30");
    expect(getWeekDates("2026-11-30")).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
    ]);
    expect(shiftWeek("2026-12-28", 1)).toBe("2027-01-04");
    expect(formatWeekRange("2026-11-30")).toContain("6 dic 2026");
    expect(formatCalendarDay("2026-12-07")).toBe("Lunes, 7 de diciembre");
  });

  it("detecta intervalos superpuestos, excluye el bloque editado y admite extremos contiguos", () => {
    const blocks: CalendarBlock[] = [
      {
        id: "first",
        taskId: null,
        type: "event",
        title: "Otro evento",
        startsAtLocal: "2026-12-07T10:30:00",
        endsAtLocal: "2026-12-07T11:30:00",
      },
      {
        id: "edited",
        taskId: null,
        type: "event",
        title: "Este evento",
        startsAtLocal: "2026-12-07T10:00:00",
        endsAtLocal: "2026-12-07T11:00:00",
      },
    ];

    expect(findCalendarOverlaps(validEvent, blocks).map((block) => block.id)).toEqual([
      "first",
      "edited",
    ]);
    expect(
      findCalendarOverlaps(validEvent, blocks, "edited").map((block) => block.id),
    ).toEqual(["first"]);
    expect(
      findCalendarOverlaps(
        { startsAtLocal: "2026-12-07T11:30", endsAtLocal: "2026-12-07T12:00" },
        blocks,
      ),
    ).toEqual([]);
  });
});
