# Timer Resume and Task Scheduling Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep the full elapsed time visible across timer pauses, add a top-right task CTA in Hoy, and optionally schedule a newly created task in the calendar.

**Architecture:** Query closed session intervals for the active task on the server and pass their total to the shared active-timer display; the active interval continues from server timestamps. Task creation reuses the existing calendar-block action and compensates by deleting the just-created task if block creation fails. Hoy gets a second trigger while retaining the current bottom trigger.

**Tech Stack:** Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, Supabase.

**Spec:** [docs/superpowers/specs/2026-12-06-timer-task-scheduling-design.md](../specs/2026-12-06-timer-task-scheduling-design.md)

## Global Constraints

- “A menos de 768 px, cada vista usa una sola columna y no presenta desplazamiento horizontal.”
- “La sesión completa se suma a la fecha local en la que comenzó; no se divide por medianoche.”
- Keep the one-active-session rule and existing Supabase RLS unchanged.
- Do not modify `supabase/schema.sql`, RLS policies, or Analytics metrics/data.
- Keep all visible copy in clear Spanish; preserve the existing Hoy bottom CTA.
- No added dependencies.

## Review Focus

- Several closed sessions plus the active interval must display their total, not just the current session; pin with unit summation and pause/resume E2E assertions.
- No closed sessions must preserve the existing initial timer behavior; pin with a zero-total unit case and the timer-start E2E case.
- An empty optional start must create no block; pin with a task-creation E2E test and database query.
- Local end-time arithmetic must cross midnight/month/year without applying the server timezone; pin with unit tests for normal and rollover intervals.
- An automatically scheduled task may overlap existing blocks without blocking creation; pin with an E2E overlap case that checks the linked block and warning.
- A failed automatic block insert must delete the new task; pin with a mocked server-action test that asserts the compensating delete and explicit failure result.

---

### Task 1: Showing accumulated timer time

**Files:**
- Modify: `src/features/timer/elapsed-time.ts`
- Modify: `src/features/today/queries.ts`
- Modify: `src/features/today/types.ts`
- Modify: `src/features/today/today-agenda.tsx`
- Modify: `src/features/timer/timer-controls.tsx`
- Test: `tests/unit/timer-date.test.ts`
- Test: `tests/e2e/timer.spec.ts`

**Interfaces:**
- Produces `sumClosedSessionSeconds(sessions: readonly { startedAt: string; endedAt: string | null }[]): number`.
- Adds `accumulatedSeconds: number` to `TodayPageData` and as a required `TimerControls` prop.
- Search all `TimerControls`/active elapsed displays; currently the component is used in Hoy only. Any existing additional call site must receive the same total, without changing Analytics calculations.

- [ ] **Step 1: Add unit cases** for zero sessions, multiple closed intervals, an interval longer than one hour, and ignoring an active interval with `endedAt: null`.
- [ ] **Step 2: Run the focused timer unit test** with `npm run test -- --run tests/unit/timer-date.test.ts`; confirm the new cases fail before implementation.
- [ ] **Step 3: Sum closed intervals server-side** for the active task in `getTodayPageData`; pass that sum to `TimerControls`, which adds the current active interval from `startedAt` and `serverNow`.
- [ ] **Step 4: Update the pause/resume E2E case** to record the elapsed value before pausing and assert the resumed display is at least that value while both database sessions remain preserved.
- [ ] **Step 5: Rerun focused timer unit and E2E tests**; confirm the accumulated value remains visible after reload and pause/resume.

### Task 2: Scheduling a task at creation

**Files:**
- Modify: `src/features/tasks/validation.ts`
- Modify: `src/features/tasks/task-form.tsx`
- Modify: `src/features/tasks/actions.ts`
- Modify: `src/features/calendar/calendar-validation.ts`
- Modify: `vitest.config.mts`
- Create: `tests/unit/task-actions.test.ts`
- Test: `tests/unit/calendar-validation.test.ts`
- Test: `tests/e2e/tasks.spec.ts`

**Interfaces:**
- Adds optional `startsAtLocal: string` to `TaskInput` and `startsAtLocal` to `TaskValidationErrors`.
- Produces `addLocalMinutes(value: string, minutes: number): string`, preserving local wall-clock timestamps and rejecting invalid values.
- On creation only, a non-empty local start is passed to `saveCalendarBlock` as a task block linked to the inserted task; the end is start plus `estimatedMinutes`. On block failure, delete the new task (and its cascading relations) and return an explicit failure.
- An empty start keeps current task-only creation. Existing overlap warnings remain non-blocking.

- [ ] **Step 1: Add focused unit cases** for empty/valid/invalid local starts, end-time addition within a day, and rollover across midnight and year end; add a mocked server-action case asserting failed block creation deletes the inserted task and returns failure.
- [ ] **Step 2: Run `npm run test -- --run tests/unit/calendar-validation.test.ts tests/unit/task-actions.test.ts`** and confirm the new validation, arithmetic, and cleanup cases fail before implementation.
- [ ] **Step 3: Add the optional `datetime-local` field** to the create form only, validate it on the server, and add the pure local-minute addition helper.
- [ ] **Step 4: Reuse `saveCalendarBlock` after task and label creation**; if it fails, delete the newly inserted task and report failure, while preserving the existing non-blocking overlap behavior.
- [ ] **Step 5: Add E2E cases** for creation without a start (no block), creation with a start (correct `task_id` and calculated end), and an overlapping auto-created block (saved with a visible warning).
- [ ] **Step 6: Run the focused calendar/action unit and task E2E tests**; confirm creation, rollback/error, calculated end and overlap expectations.

### Task 3: Hoy header CTA and verification record

**Files:**
- Modify: `src/app/(app)/hoy/page.tsx`
- Modify: `SPEC.md`
- Modify: `DESIGN.md`
- Modify: `docs/PRUEBAS.md`
- Test: `tests/e2e/timer.spec.ts`

**Interfaces:**
- Keep the existing bottom `TaskForm`; add a primary `+ Nueva tarea` button at the header’s upper right that opens the same creation flow.
- Update only the directly related Hoy CTA documentation; do not edit Analytics sections.

- [ ] **Step 1: Add an E2E case** that opens the task form from the top CTA and verifies the existing bottom CTA still opens it.
- [ ] **Step 2: Place the new CTA in the Hoy header** with a touch-friendly target and responsive layout that has no horizontal overflow below 768 px; keep the bottom CTA unchanged.
- [ ] **Step 3: Align the Hoy CTA wording/placement in `SPEC.md` and `DESIGN.md`** with the two visible entry points.
- [ ] **Step 4: Run focused timer/task E2E checks at mobile and desktop widths**; confirm both triggers work and there is no horizontal scrolling.
- [ ] **Step 5: Record at least five focused scenarios and the final lint/build results in `docs/PRUEBAS.md`.**
- [ ] **Step 6: Run `npm run lint` and `npm run build`; both must exit successfully.**
