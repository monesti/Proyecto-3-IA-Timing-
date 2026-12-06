"use server";

import {
  aggregateAnalytics,
  getAnalyticsRange,
  validateAnalyticsPeriod,
  type AnalyticsPeriod,
  type AnalyticsSummary,
} from "./analytics";
import { loadAnalyticsDataset } from "./data";

export type AnalyticsResult =
  | { ok: true; summary: AnalyticsSummary }
  | { ok: false; message: string };

export async function getAnalytics(
  period: AnalyticsPeriod,
): Promise<AnalyticsResult> {
  const validationError = validateAnalyticsPeriod(period);
  if (validationError) {
    return { ok: false, message: validationError };
  }

  const range = getAnalyticsRange(period);
  const result = await loadAnalyticsDataset(range, "all");
  if (!result.ok) {
    return result;
  }

  try {
    return {
      ok: true,
      summary: aggregateAnalytics(
        result.dataset,
        period,
        new Date().toISOString(),
      ),
    };
  } catch (error) {
    if (error instanceof RangeError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}
