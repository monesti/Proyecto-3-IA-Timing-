# Unique Signup E2E Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Access registration E2E test use a new email on every run, then verify the Access/integrity flow and prepare the feature branch for integration into `develop`.

**Architecture:** Derive a per-run email from `SUPABASE_TEST_SIGNUP_EMAIL` inside the existing Playwright registration test by inserting a timestamp suffix before `@`. Keep the configured password and existing Supabase test setup unchanged; record verified results in `docs/PRUEBAS.md`.

**Tech Stack:** TypeScript, Playwright, Next.js, Supabase Auth.

**Spec:** `docs/superpowers/specs/2026-12-06-unique-signup-e2e-design.md`

## Global Constraints

- Keep the change limited to the E2E signup test and directly related test documentation.
- Do not read, print, modify, or stage `.env.local`; the test may load its variables through the existing test setup.
- Do not add service-role credentials or delete Supabase users.
- Work on `feat/timing-mvp`; do not modify `main`.
- Run the Access/integrity checks and record their actual outcomes before any commit or branch integration.
- Ask for explicit confirmation before pushing the feature branch; do not promote to `main`.

## Review Focus

- A previously registered base email must still produce a fresh registration address; test the complete registration flow using the derived email.
- The timestamp suffix must appear before the final `@`, with the configured domain retained; verify this in the registration test.
- Confirmation-enabled and confirmation-disabled Supabase modes must both satisfy the existing success condition (confirmation notice or authenticated session); preserve and run that assertion.
- The base email must not be changed in `.env.local` or printed in logs; verify the diff and test output contain no credential values.
- Existing Access and task flows must remain intact; run their Playwright suites and the production build.

---

### Task 1: Generate a unique email in the registration test

**Files:**
- Modify: `tests/e2e/auth.spec.ts`
- Test: `tests/e2e/auth.spec.ts`

**Interfaces:**
- Consumes: `getTestCredentials("SUPABASE_TEST_SIGNUP")`, returning configured `email` and `password`.
- Produces: a per-execution signup email derived from the configured email; the configured password and existing session-or-confirmation assertion remain unchanged.

- [x] **Step 1: Derive the signup email from the configured base**

  Insert `-${Date.now()}` immediately before the final `@` in the email used by the registration test. Use that derived address in the email field and do not mutate the credential object.

- [x] **Step 2: Run the Access E2E suite**

  Run: `npm run test:e2e -- tests/e2e/auth.spec.ts`

  Expected: all 5 Access tests pass, including successful registration using an address derived from the already-configured base email.

### Task 2: Verify integrity and record results

**Files:**
- Modify: `docs/PRUEBAS.md`
- Test: `tests/e2e/auth.spec.ts`, `tests/e2e/layout.spec.ts`, `tests/e2e/tasks.spec.ts`

**Interfaces:**
- Consumes: the unique signup behavior from Task 1.
- Produces: an accurate Hito 3 integrity report with Access registration marked passed only if the rerun succeeds; future milestone items remain `No aplica`.

- [x] **Step 1: Run Access, layout, and task E2E suites**

  Run: `npm run test:e2e -- tests/e2e/auth.spec.ts` and `npm run test:e2e -- tests/e2e/layout.spec.ts tests/e2e/tasks.spec.ts`

  Expected: all 18 tests pass across both commands; no browser errors or horizontal overflow in tested desktop/mobile widths.

- [x] **Step 2: Run the production build**

  Run: `npm run build`

  Expected: build exits successfully.

- [x] **Step 3: Update the Hito 3 integrity report**

  In `docs/PRUEBAS.md`, replace the pending signup regression with the observed passing result, record exact test counts/commands, and mark the available Hito 3 integrity flow approved. Keep calendar, timer, and export as `No aplica` because those milestones are not implemented.

- [ ] **Step 4: Validate the report and worktree**

  Run: `git diff --check && git status --short --branch`

  Expected: no whitespace errors; `.env.local`, generated files, and unrelated `docs/capturas/` changes are not staged or modified by this task.

### Task 3: Prepare the `develop` integration

**Files:**
- Commit only validated Hito 3 feature files, Access test change, and related test/design/plan documentation.

**Interfaces:**
- Consumes: passing tests and approved available-flow integrity report from Task 2.
- Produces: a commit on `feat/timing-mvp`, ready for the user-confirmed push and requested integration into `develop`.

- [ ] **Step 1: Audit and stage only feature files**

  Review `git status` and stage the Hito 3 implementation/tests, `tests/e2e/auth.spec.ts`, `docs/PRUEBAS.md`, and the related design/plan documents. Exclude all unrelated `docs/capturas/` changes and confirm no environment files or generated folders are staged.

- [ ] **Step 2: Commit the verified work**

  Run: `git commit -m "fix: evita correos duplicados en prueba de registro"`

  Expected: a commit on `feat/timing-mvp` with the required Copilot co-author trailer.

- [ ] **Step 3: Request confirmation before pushing**

  Stop before `git push`; ask the user to confirm publication of `feat/timing-mvp`. After confirmation, follow the repository's `subir-a-github` procedure to update/merge into `develop`, verify the build there, and leave `main` untouched.
