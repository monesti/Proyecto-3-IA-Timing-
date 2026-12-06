"use client";

import { useEffect, useState, useTransition } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getLocalDateString } from "@/lib/local-date";
import { getAnalytics, type AnalyticsResult } from "./queries";
import { AnalyticsSummary } from "./analytics-summary";
import { PeriodSelector } from "./period-selector";
import type { AnalyticsPeriod } from "./analytics";
import { CsvForm } from "@/features/export/csv-form";

export function AnalyticsDashboard() {
  const [period, setPeriod] = useState<AnalyticsPeriod | null>(null);
  const [result, setResult] = useState<AnalyticsResult | null>(null);
  const [requestError, setRequestError] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setPeriod({ kind: "week", date: getLocalDateString(new Date()) });
  }, []);

  useEffect(() => {
    if (!period) {
      return;
    }

    let active = true;
    setResult(null);
    setRequestError("");
    startTransition(async () => {
      try {
        const nextResult = await getAnalytics(period);
        if (active) {
          setResult(nextResult);
        }
      } catch {
        if (active) {
          setRequestError(
            "No se pudieron cargar las analíticas. Comprueba tu conexión e inténtalo de nuevo.",
          );
        }
      }
    });

    return () => {
      active = false;
    };
  }, [period]);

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
            onChange={setPeriod}
          />
          {pending && (
            <p role="status" className="mt-4 text-sm text-muted-foreground">
              Actualizando analíticas…
            </p>
          )}
        </CardContent>
      </Card>

      {requestError && (
        <Alert variant="destructive">
          <AlertTitle>No se pudieron cargar las analíticas</AlertTitle>
          <AlertDescription>{requestError}</AlertDescription>
        </Alert>
      )}
      {result && !result.ok && (
        <Alert variant="destructive">
          <AlertTitle>No se pudieron cargar las analíticas</AlertTitle>
          <AlertDescription>{result.message}</AlertDescription>
        </Alert>
      )}
      {result?.ok && <AnalyticsSummary summary={result.summary} />}

      <CsvForm />
    </div>
  );
}
