"use server";

import { validateCsvRange, buildTasksCsv } from "./csv";
import type { DateRange } from "./csv";
import { loadAnalyticsDataset } from "@/features/analytics/data";

export type CsvExportResult =
  | {
      ok: true;
      csv: string;
      filename: string;
      rowCount: number;
    }
  | { ok: false; message: string };

export async function exportTasksCsv(
  range: DateRange,
): Promise<CsvExportResult> {
  const validationError = validateCsvRange(range);
  if (validationError) {
    return { ok: false, message: validationError };
  }

  const result = await loadAnalyticsDataset(range, "range");
  if (!result.ok) {
    return result;
  }

  try {
    const csvResult = buildTasksCsv(
      result.dataset,
      range,
      new Date().toISOString(),
    );

    return {
      ok: true,
      csv: csvResult.csv,
      rowCount: csvResult.rowCount,
      filename: `timing-tareas-${range.from}-${range.to}.csv`,
    };
  } catch (error) {
    if (error instanceof RangeError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}
