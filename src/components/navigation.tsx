"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  ChartNoAxesColumn,
  House,
  ListTodo,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navigationItems = [
  { label: "Hoy", href: "/hoy", icon: House },
  { label: "Tareas", href: "/tareas", icon: ListTodo },
  { label: "Calendario", href: "/calendario", icon: CalendarDays },
  { label: "Analíticas", href: "/analiticas", icon: ChartNoAxesColumn },
];

export function Navigation({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label={compact ? "Navegación inferior" : "Navegación principal"}
      className={cn(
        compact
          ? "fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-border bg-card px-2 pb-[env(safe-area-inset-bottom)] pt-2 md:hidden"
          : "flex flex-col gap-2",
        className,
      )}
    >
      {navigationItems.map(({ label, href, icon: Icon }) => {
        if (!href) {
          return (
            <span
              key={label}
              aria-disabled="true"
              title="Disponible en un próximo hito"
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground",
                compact && "min-h-14 flex-col justify-center gap-1 px-1 text-xs",
              )}
            >
              <Icon data-icon="inline-start" aria-hidden="true" />
              <span>{label}</span>
            </span>
          );
        }

        const active =
          href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={label}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "min-h-11 w-full justify-start rounded-lg px-3 text-sm",
              active && "bg-secondary text-foreground hover:bg-secondary/80",
              compact &&
                "min-h-14 flex-col justify-center gap-1 px-1 text-xs md:hidden",
            )}
          >
            <Icon data-icon="inline-start" aria-hidden="true" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
