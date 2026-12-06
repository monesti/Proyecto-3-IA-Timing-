# Analíticas y exportación CSV Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add local-day/week analytics and inclusive-range CSV export to Timing without schema changes or chart dependencies.

**Architecture:** Fetch the authenticated user's tasks, task labels, task calendar blocks, and timer sessions through the existing Supabase server client. Pure TypeScript helpers validate local ranges, aggregate blocks/sessions, separate completed and pending task metrics, and serialize CSV; shadcn controls and Tailwind cards/bars present the results.

**Tech Stack:** Next.js App Router, React, TypeScript, Supabase, Tailwind CSS, shadcn/ui, Vitest, Playwright.

**Spec:** `SPEC.md` sections 4.6–4.7 and the approved `docs/superpowers/specs/2026-12-06-analytics-export-design.md`.

## Global Constraints

- Follow the repository stack: Next.js App Router, React, TypeScript, Tailwind CSS, and shadcn/ui.
- At widths below `768 px`, use one column and no horizontal scrolling.
- All visible interface text is clear Spanish and names the concrete action.
- Use `local_start_date` to assign a complete session to its start date; do not split sessions at midnight.
- Sum every task block independently, including overlaps; exclude independent events from planned work minutes.
- Include archived tasks in CSV when they meet the range criteria; exclude permanently deleted tasks.
- Do not add chart packages or modify Supabase schema.
- Run only `tests/unit/analytics.test.ts`, `tests/unit/csv.test.ts`, `tests/e2e/analytics-export.spec.ts`, and `npm run build`.
- Do not commit or push; preserve existing unrelated working-tree changes.

## Review Focus

- Local Monday–Sunday boundaries across month/year changes must use calendar dates, not UTC conversions.
- Active sessions have no `ended_at`; count them through the server timestamp without producing negative time.
- Overlapping task blocks each add their full planned duration; events never add work minutes.
- CSV range endpoints are inclusive, and CSV quoting must preserve commas, quotes, line breaks, and Spanish characters.
- Archived tasks remain exportable by due date, block start, or session start; empty and reversed ranges must not download.

---

### Task 1: Local-period analytics

**Files:**
- Create: `src/features/analytics/analytics.ts`
- Create: `tests/unit/analytics.test.ts`

**Interfaces:**
- Produces `AnalyticsPeriod = { kind: "day" | "week"; date: string }`.
- Produces `AnalyticsDataset` containing tasks (`id`, `title`, `priority`, `status`, `estimatedMinutes`, `dueDate`, `archivedAt`, `labels`), task blocks (`taskId`, `type`, `startsAtLocal`, `endsAtLocal`), and sessions (`taskId`, `localStartDate`, `startedAt`, `endedAt`).
- Produces `getAnalyticsRange(period): { from: string; to: string }`, `validateAnalyticsPeriod(period): string | null`, and `aggregateAnalytics(dataset, period, serverNow): AnalyticsSummary`.
- `AnalyticsSummary` exposes `{ from, to, plannedMinutes, actualMinutes, days, completedTasks, pendingTasks }`; each day has `{ date, plannedMinutes, actualMinutes }` and each task row has `{ taskId, title, estimatedMinutes, actualMinutes, archivedAt }`.

- [ ] **Step 1: Add focused failing tests** named `uses inclusive local day and Monday-to-Sunday week ranges`, `sums each overlapping task block but excludes independent events`, `assigns a midnight-crossing session once to localStartDate`, and `counts an active session through serverNow while keeping completed and pending task rows separate`.
- [ ] **Step 2: Run the targeted test** with `npm run test -- --run tests/unit/analytics.test.ts`; confirm it fails because the module is not implemented.
- [ ] **Step 3: Implement the pure local-date and aggregation helpers** using existing `src/lib/local-date.ts` date utilities. Accumulate elapsed seconds before rounding final totals to the nearest minute; completed and pending task rows use their full historical actual time, while selected-period totals use only dates in that range.
- [ ] **Step 4: Run `npm run test -- --run tests/unit/analytics.test.ts`** and confirm all analytics cases pass.

### Task 2: CSV range selection and serialization

**Files:**
- Create: `src/features/export/csv.ts`
- Create: `tests/unit/csv.test.ts`

**Interfaces:**
- Consumes `AnalyticsDataset` from Task 1.
- Produces `DateRange = { from: string; to: string }`, `validateCsvRange(range): string | null`, `getCsvQuickRange(preset: "last7" | "last30", today: string): DateRange`, and `buildTasksCsv(dataset, range, serverNow): { csv: string; rowCount: number }`.

- [ ] **Step 1: Add failing tests** named `includes both CSV range endpoints`, `counts back 6 and 29 local days for the 7/30-day presets`, `rejects invalid and reversed ranges`, `includes archived tasks when due date, task block, or session start is in range`, `returns zero rows for an empty range`, and `writes required columns and escapes CSV special and Spanish characters without duplicating sessions`; verify active sessions use `serverNow`.
- [ ] **Step 2: Run `npm run test -- --run tests/unit/csv.test.ts`** and confirm the missing CSV helpers fail.
- [ ] **Step 3: Implement pure CSV helpers** with headers `Título`, `Prioridad`, `Etiquetas`, `Fecha límite`, `Estado`, `Estimación total (min)`, `Minutos planificados en el rango`, and `Minutos reales en el rango`; join labels with `; `, emit archived states as `Archivada (pendiente)` or `Archivada (completada)`, escape fields by doubling quotes and quoting special fields, and return no synthetic rows for empty ranges.
- [ ] **Step 4: Run `npm run test -- --run tests/unit/csv.test.ts`** and confirm all CSV cases pass.

### Task 3: Authenticated analytics and export data

**Files:**
- Create: `src/features/analytics/queries.ts`
- Create: `src/features/export/actions.ts`

**Interfaces:**
- `getAnalytics(period: AnalyticsPeriod): Promise<AnalyticsResult>` reads user-owned data and calls `aggregateAnalytics`.
- `exportTasksCsv(range: DateRange): Promise<CsvExportResult>` validates the range, reads user-owned data, and calls `buildTasksCsv` with one server timestamp.
- Errors return Spanish messages; no success-shaped fallback for failed Supabase reads.

- [ ] **Step 1: Implement `getAnalytics`** with `getCurrentUser()` and `createClient()`. Fetch tasks including archived rows, task-label relations and label names, task-type calendar blocks in the period, and sessions needed for period totals and all-time task progress. Treat `ended_at === null` as active and pass one server timestamp to the pure helper.
- [ ] **Step 2: Implement `exportTasksCsv`** with the same authenticated ownership pattern. Fetch tasks and labels, task blocks with local start dates in the inclusive range, and sessions with `local_start_date` in that range; rely on the task query's all-row scope so archived eligible tasks remain available.
- [ ] **Step 3: Add explicit query/validation error results** and ensure the CSV action returns filename and row count without creating a download when there are no eligible rows.
- [ ] **Step 4: Verify the two server modules compile** as part of the final `npm run build`; do not run broader test suites.

### Task 4: Analytics and CSV interface

**Files:**
- Create: `src/app/(app)/analiticas/page.tsx`
- Create: `src/features/analytics/period-selector.tsx`
- Create: `src/features/analytics/analytics-summary.tsx`
- Create: `src/features/export/csv-form.tsx`
- Modify: `src/components/navigation.tsx`

**Interfaces:**
- `PeriodSelector` selects Día/Semana and a native local date, then requests `getAnalytics`.
- `AnalyticsSummary` renders totals, simple proportional Tailwind bars, completed comparisons, and separate pending progress.
- `CsvForm` submits inclusive local dates, uses `getCsvQuickRange` for “Últimos 7 días” and “Últimos 30 días”, and downloads the returned CSV as UTF-8 with BOM.

- [ ] **Step 1: Add `Analíticas` to primary and compact navigation** as an active link to `/analiticas`.
- [ ] **Step 2: Implement the period selector** with local date initialization after hydration, week range labels from Monday through Sunday, disabled/loading feedback, and visible Spanish errors.
- [ ] **Step 3: Implement summary cards and bars** using installed shadcn Card/Field/Input/Button components and semantic tokens; never use color alone to distinguish completed/pending status.
- [ ] **Step 4: Implement CSV date controls and download** with the approved date shortcuts, validation, an explicit empty-state message, and temporary object URL cleanup.
- [ ] **Step 5: Compose `/analiticas`** with accessible headings, loading/error/empty states, and a single-column mobile layout without horizontal overflow.

### Task 5: End-to-end verification and report

**Files:**
- Create: `tests/e2e/analytics-export.spec.ts`
- Modify: `docs/PRUEBAS.md`

**Interfaces:**
- Playwright exercises the authenticated page, rendered metrics, local date controls, CSV download contents, and mobile layout.

- [ ] **Step 1: Add at least five E2E cases** for local day/week selection, block overlap/event rules, completed-versus-pending separation, CSV inclusive date/quick ranges and invalid input, archived/empty-range CSV behavior, and Spanish/UTF-8/responsive output.
- [ ] **Step 2: Run only `npm run test -- --run tests/unit/analytics.test.ts tests/unit/csv.test.ts`** and fix failures in those target files.
- [ ] **Step 3: Run only `npm run test:e2e -- tests/e2e/analytics-export.spec.ts`** and fix failures in that target file.
- [ ] **Step 4: Run `npm run build`** and confirm TypeScript and production build pass.
- [ ] **Step 5: Record actual counts and outcomes** in `docs/PRUEBAS.md`; do not run regressions, lint, integration suites, or the integralidad skill.
