import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const globalStyles = readFileSync(
  new URL("../../src/app/globals.css", import.meta.url),
  "utf8",
);

describe("tokens visuales de Timing", () => {
  it("conserva los colores de fondo, texto, acción y borde del diseño", () => {
    expect(globalStyles).toContain("--background: #ebfbf4");
    expect(globalStyles).toContain("--foreground: #153f49");
    expect(globalStyles).toContain("--primary: #007a5e");
    expect(globalStyles).toContain("--border: #d8e9e2");
  });

  it("usa una tipografía local del sistema y la escala de radio aprobada", () => {
    expect(globalStyles).toContain(
      "Inter, ui-sans-serif, system-ui, -apple-system",
    );
    expect(globalStyles).toContain("--radius: 0.5rem");
  });

  it("ignora las variables locales y mantiene visible el ejemplo sin valores", () => {
    const localEnvCheck = spawnSync(
      "git",
      ["check-ignore", "--no-index", "--quiet", ".env.local"],
      { cwd: process.cwd() },
    );
    const exampleEnvCheck = spawnSync(
      "git",
      ["check-ignore", "--no-index", "--quiet", ".env.example"],
      { cwd: process.cwd() },
    );
    const exampleEnv = readFileSync(
      new URL("../../.env.example", import.meta.url),
      "utf8",
    );

    expect(localEnvCheck.status).toBe(0);
    expect(exampleEnvCheck.status).toBe(1);
    expect(exampleEnv).toMatch(/^NEXT_PUBLIC_SUPABASE_URL=$/m);
    expect(exampleEnv).toMatch(/^NEXT_PUBLIC_SUPABASE_ANON_KEY=$/m);
    expect(exampleEnv).not.toMatch(/^[A-Z0-9_]+=.+$/m);
  });
});
