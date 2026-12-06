import { describe, expect, it } from "vitest";

import {
  buildTasksCsv,
  getCsvQuickRange,
  validateCsvRange,
} from "../../src/features/export/csv";
import type { AnalyticsDataset } from "../../src/features/analytics/analytics";

const emptyDataset: AnalyticsDataset = {
  tasks: [],
  blocks: [],
  sessions: [],
};
const serverNow = "2027-01-01T01:00:00.000Z";

describe("exportación CSV de tareas", () => {
  it("includes both CSV range endpoints", () => {
    const dataset: AnalyticsDataset = {
      ...emptyDataset,
      tasks: [
        {
          id: "start",
          title: "Inicio",
          priority: "high",
          status: "pending",
          estimatedMinutes: 20,
          dueDate: "2026-12-01",
          archivedAt: null,
          labels: [],
        },
        {
          id: "end",
          title: "Fin",
          priority: "low",
          status: "completed",
          estimatedMinutes: 30,
          dueDate: "2026-12-07",
          archivedAt: null,
          labels: [],
        },
      ],
    };

    const result = buildTasksCsv(dataset, {
      from: "2026-12-01",
      to: "2026-12-07",
    }, serverNow);

    expect(result.rowCount).toBe(2);
    expect(result.csv).toContain("Inicio");
    expect(result.csv).toContain("Fin");
  });

  it("counts back 6 and 29 local days for the 7/30-day presets", () => {
    expect(getCsvQuickRange("last7", "2027-01-01")).toEqual({
      from: "2026-12-26",
      to: "2027-01-01",
    });
    expect(getCsvQuickRange("last30", "2027-01-01")).toEqual({
      from: "2026-12-03",
      to: "2027-01-01",
    });
  });

  it("rejects invalid and reversed ranges", () => {
    expect(validateCsvRange({ from: "2026-02-30", to: "2026-03-01" }))
      .toContain("fecha");
    expect(validateCsvRange({ from: "2026-12-08", to: "2026-12-07" }))
      .toContain("posterior");
    expect(() => getCsvQuickRange("last7", "2026-02-30")).toThrow(RangeError);
  });

  it("includes archived tasks when due date, task block, or session start is in range", () => {
    const dataset: AnalyticsDataset = {
      tasks: [
        {
          id: "due",
          title: "Vence en rango",
          priority: "high",
          status: "pending",
          estimatedMinutes: 25,
          dueDate: "2026-12-05",
          archivedAt: null,
          labels: [],
        },
        {
          id: "planned",
          title: "Bloque archivado",
          priority: "medium",
          status: "completed",
          estimatedMinutes: 40,
          dueDate: null,
          archivedAt: "2026-12-10T00:00:00.000Z",
          labels: [],
        },
        {
          id: "session",
          title: "Sesión archivada",
          priority: "low",
          status: "pending",
          estimatedMinutes: 15,
          dueDate: null,
          archivedAt: "2026-12-10T00:00:00.000Z",
          labels: [],
        },
      ],
      blocks: [
        {
          taskId: "planned",
          type: "task",
          startsAtLocal: "2026-12-06T09:00:00",
          endsAtLocal: "2026-12-06T10:00:00",
        },
        {
          taskId: null,
          type: "event",
          startsAtLocal: "2026-12-06T09:00:00",
          endsAtLocal: "2026-12-06T10:00:00",
        },
      ],
      sessions: [
        {
          taskId: "session",
          localStartDate: "2026-12-07",
          startedAt: "2026-12-07T11:00:00.000Z",
          endedAt: "2026-12-07T11:20:00.000Z",
        },
      ],
    };

    const result = buildTasksCsv(dataset, {
      from: "2026-12-05",
      to: "2026-12-07",
    }, serverNow);

    expect(result.rowCount).toBe(3);
    expect(result.csv).toContain("Vence en rango");
    expect(result.csv).toContain("Bloque archivado");
    expect(result.csv).toContain("Sesión archivada");
    expect(result.csv).toContain("Archivada (completada)");
  });

  it("returns zero rows for an empty range", () => {
    const result = buildTasksCsv(emptyDataset, {
      from: "2026-12-01",
      to: "2026-12-07",
    }, serverNow);

    expect(result.rowCount).toBe(0);
    expect(result.csv.split("\r\n")).toHaveLength(1);
  });

  it("writes required columns and escapes CSV special and Spanish characters without duplicating sessions", () => {
    const dataset: AnalyticsDataset = {
      tasks: [
        {
          id: "quoted",
          title: 'Revisión, "diseño"\nmañana',
          priority: "high",
          status: "pending",
          estimatedMinutes: 90,
          dueDate: null,
          archivedAt: null,
          labels: ["español, acentos", 'etiqueta "doble"'],
        },
      ],
      blocks: [],
      sessions: [
        {
          taskId: "quoted",
          localStartDate: "2026-12-31",
          startedAt: "2026-12-31T23:30:00.000Z",
          endedAt: "2027-01-01T01:00:00.000Z",
        },
        {
          taskId: "quoted",
          localStartDate: "2026-12-31",
          startedAt: "2026-12-31T23:45:00.000Z",
          endedAt: null,
        },
      ],
    };
    const expectedHeaders = [
      "Título",
      "Prioridad",
      "Etiquetas",
      "Fecha límite",
      "Estado",
      "Estimación total (min)",
      "Minutos planificados en el rango",
      "Minutos reales en el rango",
    ].join(",");

    const included = buildTasksCsv(dataset, {
      from: "2026-12-31",
      to: "2026-12-31",
    }, serverNow);
    const excluded = buildTasksCsv(dataset, {
      from: "2027-01-01",
      to: "2027-01-01",
    }, serverNow);

    expect(included.csv.startsWith(`${expectedHeaders}\r\n`)).toBe(true);
    expect(included.csv).toContain('"Revisión, ""diseño""\nmañana"');
    expect(included.csv).toContain('"español, acentos; etiqueta ""doble"""');
    expect(included.csv).toContain(",90,0,165");
    expect(included.rowCount).toBe(1);
    expect(excluded.rowCount).toBe(0);
  });
});
