import { describe, expect, it } from "vitest";

import {
  aggregateAnalytics,
  getAnalyticsRange,
  validateAnalyticsPeriod,
  type AnalyticsDataset,
} from "../../src/features/analytics/analytics";

const emptyDataset: AnalyticsDataset = {
  tasks: [],
  blocks: [],
  sessions: [],
};

describe("rangos y agregación de analíticas", () => {
  it("uses inclusive local day and Monday-to-Sunday week ranges", () => {
    expect(getAnalyticsRange({ kind: "day", date: "2026-12-31" })).toEqual({
      from: "2026-12-31",
      to: "2026-12-31",
    });
    expect(getAnalyticsRange({ kind: "week", date: "2027-01-03" })).toEqual({
      from: "2026-12-28",
      to: "2027-01-03",
    });
  });

  it("rejects invalid local dates", () => {
    expect(
      validateAnalyticsPeriod({ kind: "day", date: "2026-02-30" }),
    ).toContain("fecha");
  });

  it("sums each overlapping task block but excludes independent events", () => {
    const dataset: AnalyticsDataset = {
      ...emptyDataset,
      blocks: [
        {
          taskId: "task-a",
          type: "task",
          startsAtLocal: "2026-12-28T09:00:00",
          endsAtLocal: "2026-12-28T10:00:00",
        },
        {
          taskId: "task-b",
          type: "task",
          startsAtLocal: "2026-12-28T09:30:00",
          endsAtLocal: "2026-12-28T11:00:00",
        },
        {
          taskId: null,
          type: "event",
          startsAtLocal: "2026-12-28T11:00:00",
          endsAtLocal: "2026-12-28T12:00:00",
        },
      ],
    };

    const summary = aggregateAnalytics(
      dataset,
      { kind: "day", date: "2026-12-28" },
      "2026-12-28T12:00:00.000Z",
    );

    expect(summary.plannedMinutes).toBe(150);
    expect(summary.days).toEqual([
      { date: "2026-12-28", plannedMinutes: 150, actualMinutes: 0 },
    ]);
  });

  it("assigns a midnight-crossing session once to localStartDate", () => {
    const dataset: AnalyticsDataset = {
      ...emptyDataset,
      sessions: [
        {
          taskId: "task-a",
          localStartDate: "2026-12-31",
          startedAt: "2026-12-31T23:30:00.000Z",
          endedAt: "2027-01-01T01:00:00.000Z",
        },
      ],
    };

    const summary = aggregateAnalytics(
      dataset,
      { kind: "week", date: "2027-01-03" },
      "2027-01-03T12:00:00.000Z",
    );

    expect(summary.actualMinutes).toBe(90);
    expect(summary.days.find((day) => day.date === "2026-12-31")?.actualMinutes)
      .toBe(90);
    expect(summary.days.find((day) => day.date === "2027-01-01")?.actualMinutes)
      .toBe(0);
  });

  it("counts an active session through serverNow while keeping completed and pending task rows separate", () => {
    const dataset: AnalyticsDataset = {
      tasks: [
        {
          id: "completed",
          title: "Completada",
          priority: "high",
          status: "completed",
          estimatedMinutes: 60,
          dueDate: null,
          archivedAt: null,
          labels: [],
        },
        {
          id: "pending",
          title: "Pendiente",
          priority: "medium",
          status: "pending",
          estimatedMinutes: 45,
          dueDate: null,
          archivedAt: "2026-12-28T00:00:00.000Z",
          labels: [],
        },
      ],
      blocks: [],
      sessions: [
        {
          taskId: "completed",
          localStartDate: "2026-12-28",
          startedAt: "2026-12-28T08:00:00.000Z",
          endedAt: "2026-12-28T09:30:00.000Z",
        },
        {
          taskId: "pending",
          localStartDate: "2026-12-28",
          startedAt: "2026-12-28T10:00:00.000Z",
          endedAt: null,
        },
      ],
    };

    const summary = aggregateAnalytics(
      dataset,
      { kind: "day", date: "2026-12-28" },
      "2026-12-28T10:15:00.000Z",
    );

    expect(summary.actualMinutes).toBe(105);
    expect(summary.completedTasks).toEqual([
      {
        taskId: "completed",
        title: "Completada",
        priority: "high",
        estimatedMinutes: 60,
        actualMinutes: 90,
        archivedAt: null,
      },
    ]);
    expect(summary.pendingTasks).toEqual([
      {
        taskId: "pending",
        title: "Pendiente",
        priority: "medium",
        estimatedMinutes: 45,
        actualMinutes: 15,
        archivedAt: "2026-12-28T00:00:00.000Z",
      },
    ]);
  });
});
