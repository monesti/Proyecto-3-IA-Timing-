import type { ReactNode } from "react";
import Link from "next/link";
import { Clock3 } from "lucide-react";

import { Navigation } from "@/components/navigation";

function Brand() {
  return (
    <Link
      href="/"
      className="inline-flex w-fit items-center gap-3 rounded-md text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      aria-label="Timing, ir a Hoy"
    >
      <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Clock3 aria-hidden="true" />
      </span>
      <span className="text-xl font-semibold tracking-tight">Timing</span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-svh bg-background text-foreground md:grid md:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="hidden border-r border-border bg-card md:flex md:flex-col md:px-5 md:py-7">
        <Brand />
        <Navigation className="mt-12" />
        <p className="mt-auto border-t border-border pt-5 text-sm leading-6 text-muted-foreground">
          Las otras secciones se habilitarán en los próximos hitos.
        </p>
      </aside>

      <div className="flex min-h-svh min-w-0 flex-col">
        <header className="flex items-center justify-between border-b border-border bg-card px-4 py-3 md:hidden">
          <Brand />
          <span className="text-sm font-medium text-muted-foreground">Hoy</span>
        </header>
        <main className="min-w-0 flex-1 pb-24 md:pb-0">{children}</main>
      </div>

      <Navigation compact />
    </div>
  );
}
