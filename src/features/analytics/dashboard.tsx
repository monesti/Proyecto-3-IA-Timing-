"use client";

import { useEffect, useMemo, useState, useTransition } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocalDate } from "@/lib/use-local-date";
import { getAnalytics, type AnalyticsResult } from "./queries";
import { AnalyticsSummary } from "./analytics-summary";
import { PeriodSelector } from "./period-selector";
import type { AnalyticsPeriod } from "./analytics";
import { CsvForm } from "@/features/export/csv-form";

export function AnalyticsDashboard() {
  const localDate = useLocalDate();
  const [selectedPeriod, setSelectedPeriod] =
    useState<AnalyticsPeriod | null>(null);
  const period = useMemo(
    () =>
      selectedPeriod ??
      (localDate ? { kind: "week" as const, date: localDate } : null),
    [localDate, selectedPeriod],
  );
  const [loadState, setLoadState] = useState<{
    periodKey: string;
    result: AnalyticsResult | null;
    error: string;
  } | null>(null);
  const [pending, startTransition] = useTransition();
  const periodKey = period ? `${period.kind}:${period.date}` : "";
  const currentLoad = loadState?.periodKey === periodKey ? loadState : null;

  useEffect(() => {
    if (!period) {
      return;
    }

    let active = true;
    startTransition(async () => {
      try {
        const nextResult = await getAnalytics(period);
        if (active) {
          setLoadState({ periodKey, result: nextResult, error: "" });
        }
      } catch {
        if (active) {
          setLoadState({
            periodKey,
            result: null,
            error:
              "No se pudieron cargar las analíticas. Comprueba tu conexión e inténtalo de nuevo.",
          });
        }
      }
    });

    return () => {
      active = false;
    };
  }, [period, periodKey]);

  return (
    <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-6 px-4 py-8 sm:px-6 md:px-10 md:py-12">
      <header className="flex min-w-0 flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Analíticas
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Compara el tiempo planificado con el real y revisa el avance de tus
          tareas.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Período de análisis</CardTitle>
        </CardHeader>
        <CardContent>
          <PeriodSelector
            period={period}
            disabled={pending || !period}
            onChange={setSelectedPeriod}
          />
          {pending && (
            <p role="status" className="mt-4 text-sm text-muted-foreground">
              Actualizando analíticas…
            </p>
          )}
        </CardContent>
      </Card>

      {currentLoad?.error && (
        <Alert variant="destructive">
          <AlertTitle>No se pudieron cargar las analíticas</AlertTitle>
          <AlertDescription>{currentLoad.error}</AlertDescription>
        </Alert>
      )}
      {currentLoad?.result && !currentLoad.result.ok && (
        <Alert variant="destructive">
          <AlertTitle>No se pudieron cargar las analíticas</AlertTitle>
          <AlertDescription>{currentLoad.result.message}</AlertDescription>
        </Alert>
      )}
      {currentLoad?.result?.ok && (
        <AnalyticsSummary summary={currentLoad.result.summary} />
      )}

      <CsvForm />
    </div>
  );
}
